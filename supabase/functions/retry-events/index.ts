import { adminClient, MAX_ATTEMPTS, processEvent } from '../_shared/process.ts'
import { timingSafeEqual } from '../_shared/signature.ts'

// Sweeper: re-processes events that were stored but not completed (crash, timeout, API error).
// Authenticated with the service-role key as a bearer token (called by pg_cron).
Deno.serve(async (req) => {
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const bearer = (req.headers.get('authorization') ?? '').replace('Bearer ', '')
  if (!serviceKey || !bearer || !timingSafeEqual(bearer, serviceKey)) {
    return new Response('Unauthorized', { status: 401 })
  }

  const sb = adminClient()
  const oneMinAgo = new Date(Date.now() - 60_000).toISOString()
  const twoMinAgo = new Date(Date.now() - 120_000).toISOString()

  const { data, error } = await sb
    .from('processing_events')
    .select('whatsapp_message_id')
    .or('status.in.(pending,failed),and(status.eq.processing,updated_at.lt.' + twoMinAgo + ')')
    .lt('attempts', MAX_ATTEMPTS)
    .lt('updated_at', oneMinAgo)
    .order('created_at', { ascending: true })
    .limit(10)
  if (error) return new Response(error.message, { status: 500 })

  const results = await Promise.allSettled((data ?? []).map((r) => processEvent(sb, r.whatsapp_message_id)))

  // housekeeping: drop old rate-limit windows
  await sb.from('rate_limits').delete().lt('window_start', new Date(Date.now() - 3600_000).toISOString())

  return Response.json({ picked: data?.length ?? 0, ok: results.filter((r) => r.status === 'fulfilled').length })
})
