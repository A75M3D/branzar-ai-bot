// Creates a DEMO admin user in YOUR Supabase project and prints the credentials ONCE.
// Usage: npm run seed:admin   (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local)
// Optional: ADMIN_EMAIL / ADMIN_PASSWORD. Without ADMIN_PASSWORD a random one is generated.
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'node:crypto'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const email = process.env.ADMIN_EMAIL || 'admin@branzar.test'
const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString('base64url')
const sb = createClient(url, key, { auth: { persistSession: false } })

const { data, error } = await sb.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { full_name: 'مدير BranZar (تجريبي)' },
})
if (error) {
  console.error('Could not create admin user:', error.message)
  process.exit(1)
}
const id = data.user.id

const up = await sb.from('profiles').update({ role: 'admin' }).eq('id', id)
if (up.error) console.error('Could not set admin role:', up.error.message)

const biz = await sb.from('businesses').insert({
  owner_id: id,
  business_name: 'نشاط تجريبي',
  business_category: 'خدمات',
  country: 'السودان',
  business_knowledge: 'نشاط تجريبي لاختبار المنصة.\nساعات العمل: من 9 صباحاً إلى 5 مساءً (مثال).',
  onboarding_completed: true,
})
if (biz.error) console.error('Could not create demo business:', biz.error.message)

console.log('\nDemo admin created. Save these now, they are not stored anywhere:')
console.log('  email:    ' + email)
console.log('  password: ' + password + '\n')
