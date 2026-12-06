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
      if (!phoneNumberId) continue
      for (const m of value?.messages ?? []) {
        // Only plain text messages are answered; media/other types are ignored.
        if (m?.type !== 'text' || !m?.text?.body || !m?.id || !m?.from) continue
        out.push({
          phone_number_id: String(phoneNumberId),
          waba_id: entry?.id ? String(entry.id) : null,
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
  const raw = new Uint8Array(await req.arrayBuffer())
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

  // Durable storage FIRST. If this fails we return 500 so Meta retries delivery.
  // Duplicate deliveries are ignored thanks to the unique whatsapp_message_id.
  const sb = adminClient()
  const { error } = await sb.from('processing_events').upsert(
    events.map((e) => ({ whatsapp_message_id: e.wamid, payload: e })),
    { onConflict: 'whatsapp_message_id', ignoreDuplicates: true },
  )
  if (error) {
    console.error('event storage failed', error.message)
    return new Response('storage error', { status: 500 })
  }

  // Fast path: process after acknowledging. If the worker dies, the stored event is picked
  // up by the retry-events sweeper (scheduled with pg_cron, see README).
  const work = Promise.allSettled(events.map((e) => processEvent(sb, e.wamid)))
  try {
    EdgeRuntime?.waitUntil(work)
  } catch {
    // not running on the Supabase Edge runtime (e.g. local tests)
  }
  return new Response('OK', { status: 200 })
})
