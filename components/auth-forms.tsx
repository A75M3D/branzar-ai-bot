'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { createClient, publicPath } from '@/lib/supabase/client'
import { arabicAuthError } from '@/lib/auth-errors'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { Notice } from '@/components/ui/notice'

function Submit({ busy, children }: { busy: boolean; children: React.ReactNode }) {
  return (
    <Button type='submit' size='lg' className='w-full' disabled={busy}>
      {busy && <Loader2 className='h-4 w-4 animate-spin' />}
      {children}
    </Button>
  )
}

export function LoginForm({ authError }: { authError?: boolean }) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(authError ? 'انتهت صلاحية الرابط، حاول مجدداً' : null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setBusy(true)
    try {
      const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password })
      if (error) { setErr(arabicAuthError(error.message)); return }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setErr('خدمة تسجيل الدخول غير مهيأة بعد. يرجى إعداد اتصال Supabase ثم إعادة المحاولة.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      {err && <Notice type='error'>{err}</Notice>}
      <Field label='البريد الإلكتروني'>
        <Input type='email' dir='ltr' required autoComplete='email' value={email} onChange={(e) => setEmail(e.target.value)} placeholder='name@example.com' />
      </Field>
      <Field label='كلمة المرور'>
        <Input type='password' dir='ltr' required autoComplete='current-password' value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <div className='text-start'>
        <Link href='/forgot-password' className='text-sm font-bold text-brand hover:text-brand-deep'>نسيت كلمة المرور؟</Link>
      </div>
      <Submit busy={busy}>تسجيل الدخول</Submit>
      <p className='text-center text-sm text-muted'>
        ليس لديك حساب؟ <Link href='/register' className='font-bold text-brand'>أنشئ حساباً</Link>
      </p>
    </form>
  )
}

export function RegisterForm() {
  const router = useRouter()
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    if (f.name.trim().length < 2) return setErr('أدخل اسمك الكامل')
    if (f.password.length < 8) return setErr('كلمة المرور يجب ألا تقل عن 8 أحرف')
    setBusy(true)
    try {
      const { data, error } = await createClient().auth.signUp({
        email: f.email.trim(),
        password: f.password,
        options: { data: { full_name: f.name.trim() }, emailRedirectTo: `${location.origin}${publicPath('/auth/callback')}?next=/onboarding` },
      })
      if (error) return setErr(arabicAuthError(error.message))
      if (data.session) { router.push('/onboarding'); router.refresh() }
      else setSent(true)
    } catch {
      setErr('خدمة التسجيل غير مهيأة بعد. يرجى إعداد اتصال Supabase ثم إعادة المحاولة.')
    } finally { setBusy(false) }
  }

  if (sent)
    return <Notice type='success'>أرسلنا رابط التأكيد إلى بريدك الإلكتروني. افتح الرسالة ثم اضغط على الرابط لإكمال التسجيل.</Notice>

  return (
    <form onSubmit={submit} className='space-y-4'>
      {err && <Notice type='error'>{err}</Notice>}
      <Field label='الاسم الكامل'>
        <Input required autoComplete='name' value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label='البريد الإلكتروني'>
        <Input type='email' dir='ltr' required autoComplete='email' value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder='name@example.com' />
      </Field>
      <Field label='كلمة المرور' hint='8 أحرف على الأقل'>
        <Input type='password' dir='ltr' required minLength={8} autoComplete='new-password' value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
      </Field>
      <Submit busy={busy}>إنشاء الحساب</Submit>
      <p className='text-center text-sm text-muted'>
        لديك حساب بالفعل؟ <Link href='/login' className='font-bold text-brand'>سجّل الدخول</Link>
      </p>
    </form>
  )
}

export function ForgotForm() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    setBusy(true)
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${location.origin}${publicPath('/auth/callback')}?next=/reset-password`,
      })
      if (error) return setErr(arabicAuthError(error.message))
      setSent(true)
    } catch { setErr('خدمة استعادة الحساب غير مهيأة بعد. يرجى المحاولة لاحقاً.') }
    finally { setBusy(false) }
  }

  if (sent) return <Notice type='success'>إن كان البريد مسجلاً لدينا فسيصلك رابط لإعادة تعيين كلمة المرور خلال دقائق.</Notice>

  return (
    <form onSubmit={submit} className='space-y-4'>
      {err && <Notice type='error'>{err}</Notice>}
      <Field label='البريد الإلكتروني'>
        <Input type='email' dir='ltr' required value={email} onChange={(e) => setEmail(e.target.value)} placeholder='name@example.com' />
      </Field>
      <Submit busy={busy}>إرسال رابط الاستعادة</Submit>
      <p className='text-center text-sm text-muted'>
        <Link href='/login' className='font-bold text-brand'>العودة لتسجيل الدخول</Link>
      </p>
    </form>
  )
}

export function ResetForm() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setErr(null)
    if (password.length < 8) return setErr('كلمة المرور يجب ألا تقل عن 8 أحرف')
    setBusy(true)
    try {
      const { error } = await createClient().auth.updateUser({ password })
      if (error) return setErr('تعذّر تغيير كلمة المرور. افتح رابط الاستعادة من بريدك مرة أخرى.')
      router.push('/dashboard'); router.refresh()
    } catch { setErr('تعذّر تغيير كلمة المرور. تأكد من إعداد قاعدة البيانات ثم أعد المحاولة.') }
    finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit} className='space-y-4'>
      {err && <Notice type='error'>{err}</Notice>}
      <Field label='كلمة المرور الجديدة' hint='8 أحرف على الأقل'>
        <Input type='password' dir='ltr' required minLength={8} autoComplete='new-password' value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <Submit busy={busy}>حفظ كلمة المرور</Submit>
    </form>
  )
}
