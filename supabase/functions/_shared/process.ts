import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { generateReply, normalizeHistory } from './claude.ts'
import { sendText } from './whatsapp.ts'

export const MAX_ATTEMPTS = 5

export type EventPayload = {
  phone_number_id: string
  waba_id: string | null
  from: string
  text: string
  wamid: string
  profile_name?: string | null
}

type EventRow = { id: string; attempts: number; payload: EventPayload; reply_wamid: string | null; reply_text: string | null }

export function adminClient(): SupabaseClient {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** Claims the event atomically, runs it, and records the outcome. Safe to call repeatedly. */
export async function processEvent(sb: SupabaseClient, wamid: string): Promise<string> {
  const { data: claimed, error: claimErr } = await sb.rpc('claim_processing_event', {
    p_wamid: wamid,
    p_max_attempts: MAX_ATTEMPTS,
  })
  if (claimErr) throw new Error('claim failed: ' + claimErr.message)
  const ev = (claimed as EventRow[] | null)?.[0]
  if (!ev) return 'not_claimed'

  try {
    const status = await run(sb, ev)
    await sb.from('processing_events').update({ status, last_error: null }).eq('id', ev.id)
    return status
  } catch (e) {
    const msg = String((e as Error)?.message ?? e).slice(0, 500)
    console.error('event failed', ev.id, msg)
    await sb
      .from('processing_events')
      .update({ status: ev.attempts >= MAX_ATTEMPTS ? 'dead' : 'failed', last_error: msg })
      .eq('id', ev.id)
    return 'failed'
  }
}

async function run(sb: SupabaseClient, ev: EventRow): Promise<string> {
  const p = ev.payload

  // 1) Identify the tenant ONLY by phone_number_id
  const { data: biz, error: bizErr } = await sb
    .from('businesses')
    .select(
      'id, business_name, business_knowledge, assistant_active, whatsapp_business_account_id, assistant_settings(response_language, response_tone, max_replies_per_minute)',
    )
    .eq('whatsapp_phone_number_id', p.phone_number_id)
    .maybeSingle()
  if (bizErr) throw new Error('business lookup: ' + bizErr.message)
  if (!biz) return 'skipped'
  if (biz.whatsapp_business_account_id && p.waba_id && biz.whatsapp_business_account_id !== p.waba_id) return 'skipped'

  const settings = Array.isArray(biz.assistant_settings) ? biz.assistant_settings[0] : biz.assistant_settings
  const now = new Date().toISOString()

  // 2) Store the conversation + incoming message (idempotent)
  const { data: conv, error: convErr } = await sb
    .from('conversations')
    .upsert(
      { business_id: biz.id, customer_phone: p.from, last_message: p.text.slice(0, 500), last_message_at: now },
      { onConflict: 'business_id,customer_phone' },
    )
    .select('id')
    .single()
  if (convErr) throw new Error('conversation upsert: ' + convErr.message)

  const { error: inErr } = await sb.from('messages').upsert(
    {
      business_id: biz.id,
      conversation_id: conv.id,
      customer_phone: p.from,
      direction: 'incoming',
      message_text: p.text,
      whatsapp_message_id: p.wamid,
    },
    { onConflict: 'whatsapp_message_id', ignoreDuplicates: true },
  )
  if (inErr) throw new Error('store incoming: ' + inErr.message)

  // 3) Is the assistant on?
  if (!biz.assistant_active) return 'skipped'

  let reply = ev.reply_text
  let outWamid = ev.reply_wamid

  if (!outWamid) {
    // 4) Atomic rate limit per customer
    const limit = Math.min(settings?.max_replies_per_minute ?? 5, 10)
    const { data: allowed, error: rlErr } = await sb.rpc('consume_reply_quota', {
      p_business_id: biz.id,
      p_customer_phone: p.from,
      p_limit: limit,
    })
    if (rlErr) throw new Error('rate limit: ' + rlErr.message)
    if (!allowed) return 'rate_limited'

    // 5) Last 10 messages of THIS conversation of THIS business
    const { data: rows, error: hErr } = await sb
      .from('messages')
      .select('direction, message_text, created_at')
      .eq('business_id', biz.id)
      .eq('conversation_id', conv.id)
      .order('created_at', { ascending: false })
      .limit(10)
    if (hErr) throw new Error('history: ' + hErr.message)
    const history = normalizeHistory((rows ?? []).reverse())

    // 6) Claude
    reply = await generateReply({
      businessName: biz.business_name,
      knowledge: biz.business_knowledge,
      language: settings?.response_language ?? 'ar',
      tone: settings?.response_tone ?? 'friendly',
      history,
    })

    // 7) Send, then durably record that the reply was sent BEFORE any other bookkeeping
    outWamid = (await sendText(p.phone_number_id, p.from, reply)) ?? 'sent-' + ev.id
    await sb.from('processing_events').update({ reply_wamid: outWamid, reply_text: reply }).eq('id', ev.id)
  }

  // 8) Store outgoing message + update conversation (idempotent on retry)
  const { error: outErr } = await sb.from('messages').upsert(
    {
      business_id: biz.id,
      conversation_id: conv.id,
      customer_phone: p.from,
      direction: 'outgoing',
      message_text: reply!,
      whatsapp_message_id: outWamid,
    },
    { onConflict: 'whatsapp_message_id', ignoreDuplicates: true },
  )
  if (outErr) throw new Error('store outgoing: ' + outErr.message)
  await sb
    .from('conversations')
    .update({ last_message: reply!.slice(0, 500), last_message_at: new Date().toISOString() })
    .eq('id', conv.id)
  return 'done'
}
