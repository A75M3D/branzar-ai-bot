import { adminClient, processEvent, type EventPayload } from '../_shared/process.ts'
import { timingSafeEqual, verifySignature } from '../_shared/signature.ts'

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined

// deno-lint-ignore no-explicit-any
function extract(body: any): EventPayload[] {
  const out: EventPayload[] = []
  for (const entry of body?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      if (change?.field !== 'messages') continue
      const value = change.value
      const phoneNumberId = value?.metadata?.phone_number_id
      if (typeof phoneNumberId !== 'string' || !/^\d{5,30}$/.test(phoneNumberId)) continue
      for (const m of (Array.isArray(value?.messages) ? value.messages : []).slice(0, 100)) {
        // Only plain text messages are answered; media/other types are ignored.
        if (m?.type !== 'text' || typeof m?.text?.body !== 'string' || !m.text.body.trim() || typeof m?.id !== 'string' || !/^wamid\.[A-Za-z0-9._-]{1,250}$/.test(m.id) || typeof m?.from !== 'string' || !/^\d{5,20}$/.test(m.from)) continue
        const waba = typeof entry?.id === 'string' && /^\d{5,30}$/.test(entry.id) ? entry.id : null
        out.push({
          phone_number_id: String(phoneNumberId),
          waba_id: waba,
          from: String(m.from),
          text: String(m.text.body).slice(0, 2000),
          wamid: String(m.id),
          profile_name: value?.contacts?.[0]?.profile?.name ?? null,
        })
      }
    }
  }
  return out
}

async function readLimitedBody(req: Request, maxBytes: number): Promise<Uint8Array | null> {
  const declared = Number(req.headers.get('content-length') || 0)
  if (declared > maxBytes) return null
  if (!req.body) return new Uint8Array()
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) { await reader.cancel(); return null }
    chunks.push(value)
  }
  const result = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength }
  return result
}

Deno.serve(async (req) => {
  // Meta webhook verification handshake
  if (req.method === 'GET') {
    const url = new URL(req.url)
    const mode = url.searchParams.get('hub.mode')
    const token = url.searchParams.get('hub.verify_token')
    const challenge = url.searchParams.get('hub.challenge')
    const expected = Deno.env.get('WHATSAPP_VERIFY_TOKEN')
    if (mode === 'subscribe' && expected && token && challenge && timingSafeEqual(token, expected)) {
      return new Response(challenge, { status: 200, headers: { 'content-type': 'text/plain' } })
    }
    return new Response('Forbidden', { status: 403 })
  }

  if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 })

  // Signature is computed over the raw bytes
  const raw = await readLimitedBody(req, 1_000_000)
  if (!raw) return new Response('Payload Too Large', { status: 413 })
  const secret = Deno.env.get('META_APP_SECRET')
  if (!secret || !(await verifySignature(raw, req.headers.get('x-hub-signature-256'), secret))) {
    return new Response('Invalid signature', { status: 401 })
  }

  // deno-lint-ignore no-explicit-any
  let body: any
  try {
    body = JSON.parse(new TextDecoder().decode(raw))
  } catch {
    return new Response('Bad request', { status: 400 })
  }
  if (body?.object !== 'whatsapp_business_account') return new Response('ignored', { status: 200 })

  const events = extract(body)
  if (!events.length) return new Response('OK', { status: 200 }) // statuses, media, etc.

  const configuredPhoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID')
  const configuredWabaId = Deno.env.get('WHATSAPP_BUSINESS_ACCOUNT_ID')
  if (!configuredPhoneNumberId || !configuredWabaId) {
    return new Response('WhatsApp account configuration is incomplete', { status: 503 })
  }
  const matchingEvents = events.filter((event) =>
    event.phone_number_id === configuredPhoneNumberId && event.waba_id === configuredWabaId
  )
  if (!matchingEvents.length) return new Response('OK', { status: 200 })

  // Durable storage FIRST. If this fails we return 500 so Meta retries delivery.
  // Duplicate deliveries are ignored thanks to the unique whatsapp_message_id.
  const sb = adminClient()
  const { error } = await sb.from('processing_events').upsert(
    matchingEvents.map((e) => ({ whatsapp_message_id: e.wamid, payload: e })),
    { onConflict: 'whatsapp_message_id', ignoreDuplicates: true },
  )
  if (error) {
    console.error('event storage failed', error.message)
    return new Response('storage error', { status: 500 })
  }

  // Fast path: process after acknowledging. If the worker dies, the stored event is picked
  // up by the retry-events sweeper (scheduled with pg_cron, see README).
  const work = Promise.allSettled(matchingEvents.map((e) => processEvent(sb, e.wamid)))
  try {
    EdgeRuntime?.waitUntil(work)
  } catch {
    // not running on the Supabase Edge runtime (e.g. local tests)
  }
  return new Response('OK', { status: 200 })
})
