#!/usr/bin/env node

import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'

const DEFAULT_SITE_URL = 'https://a75m3d.github.io/branzar-ai-bot/'
const DEFAULT_WEBHOOK_URL = 'https://zqddhzkhpgsbrrrepmcb.supabase.co/functions/v1/whatsapp-webhook'
const DEFAULT_RETRY_URL = 'https://zqddhzkhpgsbrrrepmcb.supabase.co/functions/v1/retry-events'

function loadDotEnv(path = '.env.local') {
  try {
    const text = readFileSync(path, 'utf8')
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!match || process.env[match[1]] !== undefined) continue
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
    }
  } catch {}
}

loadDotEnv()

const mode = process.env.SMOKE_MODE ?? 'contract'
const siteUrl = process.env.SMOKE_SITE_URL ?? DEFAULT_SITE_URL
const webhookUrl = process.env.SMOKE_WEBHOOK_URL ?? DEFAULT_WEBHOOK_URL
const retryUrl = process.env.SMOKE_RETRY_URL ?? DEFAULT_RETRY_URL
const verifyToken = process.env.SMOKE_VERIFY_TOKEN
const secret = process.env.SMOKE_META_APP_SECRET
const phoneNumberId = process.env.SMOKE_PHONE_NUMBER_ID
const wabaId = process.env.SMOKE_WABA_ID
const to = process.env.SMOKE_TO

let passed = 0
let failed = 0
let skipped = 0

function report(name, ok, detail = '') {
  if (ok === null) {
    skipped++
    console.log(`⚪ SKIP  ${name}${detail ? ` — ${detail}` : ''}`)
  } else if (ok) {
    passed++
    console.log(`✅ PASS  ${name}${detail ? ` — ${detail}` : ''}`)
  } else {
    failed++
    console.log(`❌ FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

async function request(url, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function expectStatus(name, url, expected, options = {}) {
  try {
    const response = await request(url, options)
    const body = (await response.text()).replace(/\s+/g, ' ').slice(0, 180)
    report(name, response.status === expected, `HTTP ${response.status}${body ? `: ${body}` : ''}`)
    return response
  } catch (error) {
    report(name, false, error instanceof Error ? error.message : String(error))
    return null
  }
}

console.log(`\nBranZar AI Bot smoke test (${mode})`)
console.log(`Site: ${siteUrl}`)
console.log(`Webhook: ${webhookUrl}`)
console.log('')

await expectStatus('الموقع المنشور متاح', siteUrl, 200)

if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
  await expectStatus('عنوان Supabase متاح', process.env.NEXT_PUBLIC_SUPABASE_URL, 404)
} else {
  report('عنوان Supabase متاح', null, 'ضع NEXT_PUBLIC_SUPABASE_URL أو اترك الفحص العام يعمل')
}

const badQuery = new URL(webhookUrl)
badQuery.searchParams.set('hub.mode', 'subscribe')
badQuery.searchParams.set('hub.verify_token', '__invalid_smoke_token__')
badQuery.searchParams.set('hub.challenge', 'smoke-challenge')
await expectStatus('الـWebhook يرفض رمز التحقق الخاطئ', badQuery, 403)

await expectStatus(
  'الـWebhook يرفض POST دون توقيع Meta',
  webhookUrl,
  401,
  { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"object":"whatsapp_business_account"}' },
)

await expectStatus('وظيفة retry-events محمية', retryUrl, 401, { method: 'POST' })

if (verifyToken) {
  const query = new URL(webhookUrl)
  query.searchParams.set('hub.mode', 'subscribe')
  query.searchParams.set('hub.verify_token', verifyToken)
  query.searchParams.set('hub.challenge', 'branzar-smoke-challenge')
  await expectStatus('مصافحة Meta الحقيقية تعمل', query, 200)
} else {
  report('مصافحة Meta الحقيقية تعمل', null, 'SMOKE_VERIFY_TOKEN غير موجود')
}

if (mode === 'live') {
  if (!secret || !phoneNumberId || !wabaId || !to) {
    report('اختبار Webhook الحي', false, 'يلزم SMOKE_META_APP_SECRET وSMOKE_PHONE_NUMBER_ID وSMOKE_WABA_ID وSMOKE_TO')
  } else if (process.env.SMOKE_ALLOW_LIVE !== '1') {
    report('اختبار Webhook الحي', false, 'للحماية اكتب SMOKE_ALLOW_LIVE=1 صراحة قبل تشغيله')
  } else {
    const payload = {
      object: 'whatsapp_business_account',
      entry: [{
        id: wabaId,
        changes: [{
          field: 'messages',
          value: {
            metadata: { phone_number_id: phoneNumberId },
            contacts: [{ profile: { name: 'BranZar Smoke Test' } }],
            messages: [{
              from: to,
              id: `wamid.smoke_${Date.now()}`,
              type: 'text',
              text: { body: process.env.SMOKE_TEXT ?? 'اختبار BranZar: ما هي خدماتكم؟' },
            }],
          },
        }],
      }],
    }
    const raw = JSON.stringify(payload)
    const signature = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`
    await expectStatus('اختبار Webhook الحي وقبول payload موقّع', webhookUrl, 200, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-hub-signature-256': signature },
      body: raw,
    })
    console.log('  ملاحظة: وضع live قد يولّد ردًا حقيقيًا إلى SMOKE_TO إذا كانت البيانات مطابقة.')
  }
} else {
  report('اختبار Webhook الحي', null, 'شغّل SMOKE_MODE=live فقط بعد تجهيز القيم ومراجعة أثر الإرسال')
}

console.log(`\nالنتيجة: ${passed} ناجح، ${failed} فاشل، ${skipped} متروك.`)
process.exitCode = failed ? 1 : 0
