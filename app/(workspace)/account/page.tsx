'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LoaderCircle, Save, UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { Notice } from '@/components/ui/notice'

export default function AccountPage() {
  const router = useRouter()
  const [id, setId] = useState('')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    let alive = true
    async function load() {
      const sb = createClient(); const { data: { user } } = await sb.auth.getUser()
      if (!user) { router.replace('/login'); return }
      setId(user.id); setEmail(user.email || '')
      const { data } = await sb.from('profiles').select('full_name').eq('id', user.id).maybeSingle()
      if (alive) { setName(data?.full_name || user.user_metadata?.full_name || ''); setLoading(false) }
    }
    load().catch(() => { if (alive) { setError('تعذّر تحميل الحساب.'); setLoading(false) } })
    return () => { alive = false }
  }, [router])
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaved(false)
    const value = name.trim()
    if (value.length < 2 || value.length > 120) { setError('الاسم يجب أن يكون بين حرفين و120 حرفاً.'); return }
    setBusy(true)
    const { error: saveError } = await createClient().from('profiles').update({ full_name: value }).eq('id', id)
    setBusy(false)
    if (saveError) setError('تعذّر حفظ الاسم.'); else setSaved(true)
  }
  if (loading) return <div className='grid min-h-[40vh] place-items-center'><LoaderCircle className='h-6 w-6 animate-spin text-brand' /></div>
  return <div className='mx-auto max-w-2xl'><div className='mb-7'><p className='text-sm font-bold text-brand'>إعدادات الحساب</p><h1 className='mt-1 text-3xl font-extrabold text-ink'>حسابك</h1><p className='mt-2 text-sm text-muted'>حدّث الاسم الذي يظهر لك داخل مساحة العمل.</p></div>{error && <div className='mb-5'><Notice type='error'>{error}</Notice></div>}{saved && <div className='mb-5'><Notice type='success'>تم حفظ الاسم.</Notice></div>}
    <form onSubmit={submit}><Card><CardContent className='space-y-5 !pt-6'><div className='flex items-center gap-3 border-b border-line pb-4'><span className='grid h-11 w-11 place-items-center rounded-xl bg-brand-light text-brand'><UserRound className='h-5 w-5' /></span><div><h2 className='font-extrabold'>البيانات الشخصية</h2><p className='text-sm text-muted'>البريد الإلكتروني للقراءة فقط في هذه النسخة.</p></div></div><Field label='الاسم الكامل'><Input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></Field><Field label='البريد الإلكتروني'><Input type='email' dir='ltr' value={email} readOnly disabled /></Field></CardContent></Card><div className='mt-5 flex justify-end'><Button type='submit' size='lg' disabled={busy}>{busy ? <LoaderCircle className='h-4 w-4 animate-spin' /> : <Save className='h-4 w-4' />}{busy ? 'جارٍ الحفظ…' : 'حفظ'}</Button></div></form>
  </div>
}
