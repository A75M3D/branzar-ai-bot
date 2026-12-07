'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bot, LoaderCircle, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Select } from '@/components/ui/input'
import { Notice } from '@/components/ui/notice'

export default function AssistantSettingsPage() {
  const router = useRouter()
  const [businessId, setBusinessId] = useState('')
  const [f, setF] = useState({ response_language: 'ar', response_tone: 'friendly', max_replies_per_minute: 5 })
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    let alive = true
    async function load() {
      const sb = createClient(); const { data: { user } } = await sb.auth.getUser()
      if (!user) { router.replace('/login'); return }
      const { data: biz, error: bizError } = await sb.from('businesses').select('id').eq('owner_id', user.id).maybeSingle()
      if (!alive) return
      if (bizError) setError('تعذّر تحميل النشاط.')
      else if (!biz) router.replace('/onboarding')
      else {
        setBusinessId(biz.id)
        const { data, error: settingsError } = await sb.from('assistant_settings').select('response_language,response_tone,max_replies_per_minute').eq('business_id', biz.id).maybeSingle()
        if (settingsError) setError('تعذّر تحميل الإعدادات. تأكد من تطبيق مهاجرات قاعدة البيانات.')
        else if (data) setF({ response_language: data.response_language, response_tone: data.response_tone, max_replies_per_minute: data.max_replies_per_minute })
      }
      setLoading(false)
    }
    load().catch(() => { if (alive) { setError('تعذّر الاتصال بقاعدة البيانات.'); setLoading(false) } })
    return () => { alive = false }
  }, [router])
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(''); setSaved(false)
    const { error: saveError } = await createClient().from('assistant_settings').update(f).eq('business_id', businessId)
    setBusy(false)
    if (saveError) setError('تعذّر حفظ الإعدادات.'); else { setSaved(true); router.refresh() }
  }
  if (loading) return <div className='grid min-h-[40vh] place-items-center'><LoaderCircle className='h-6 w-6 animate-spin text-brand' /></div>
  return <div className='mx-auto max-w-3xl'><div className='mb-7'><p className='text-sm font-bold text-brand'>الإعدادات</p><h1 className='mt-1 text-3xl font-extrabold text-ink'>إعدادات المساعد</h1><p className='mt-2 text-sm leading-6 text-muted'>اختر أسلوب الرد وحدد حد الأمان لكل عميل في الدقيقة.</p></div>
    {error && <div className='mb-5'><Notice type='error'>{error}</Notice></div>}{saved && <div className='mb-5'><Notice type='success'>تم حفظ الإعدادات.</Notice></div>}
    <form onSubmit={submit}><Card><CardContent className='space-y-5 !pt-6'><div className='flex gap-3 border-b border-line pb-4'><span className='grid h-11 w-11 place-items-center rounded-xl bg-brand-light text-brand'><Bot className='h-5 w-5' /></span><div><h2 className='font-extrabold'>كيف يتحدث مساعدك؟</h2><p className='mt-1 text-sm text-muted'>سيظل ملتزماً بمعلومات نشاطك مهما كانت النبرة.</p></div></div>
      <Field label='لغة الرد'><Select value={f.response_language} onChange={(e) => setF({ ...f, response_language: e.target.value })}><option value='ar'>العربية</option><option value='en'>الإنجليزية</option><option value='auto'>مطابقة لغة العميل</option></Select></Field>
      <Field label='نبرة الرد'><Select value={f.response_tone} onChange={(e) => setF({ ...f, response_tone: e.target.value })}><option value='friendly'>ودودة وبسيطة</option><option value='professional'>مهنية ورسمية</option><option value='brief'>مختصرة ومباشرة</option></Select></Field>
      <Field label='أقصى ردود في الدقيقة لكل عميل' hint='الحد المدعوم حالياً بين رد واحد و5 ردود في الدقيقة.'><Select value={f.max_replies_per_minute} onChange={(e) => setF({ ...f, max_replies_per_minute: Number(e.target.value) })}>{[1,2,3,4,5].map((n) => <option key={n} value={n}>{n} ردود</option>)}</Select></Field>
      <p className='rounded-xl bg-brand-light/70 p-4 text-sm leading-6 text-brand-deep'>إذا لم توجد إجابة في قاعدة المعرفة، يجب على المساعد أن يوضح ذلك بدلاً من اختلاق معلومة.</p>
    </CardContent></Card><div className='mt-5 flex justify-end'><Button type='submit' size='lg' disabled={busy || !businessId}>{busy ? <LoaderCircle className='h-4 w-4 animate-spin' /> : <Save className='h-4 w-4' />}{busy ? 'جارٍ الحفظ…' : 'حفظ الإعدادات'}</Button></div></form>
  </div>
}
