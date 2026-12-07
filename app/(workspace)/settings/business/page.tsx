'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LoaderCircle, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { businessSchema, knowledgeSchema } from '@/lib/validation'
import { normalizePhone } from '@/lib/utils'
import { KnowledgeEditor } from '@/components/knowledge-editor'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Field } from '@/components/ui/input'
import { Notice } from '@/components/ui/notice'

export default function BusinessSettingsPage() {
  const router = useRouter()
  const [id, setId] = useState('')
  const [f, setF] = useState({ business_name: '', business_category: '', country: '', whatsapp_phone_number: '', business_knowledge: '' })
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    async function load() {
      const sb = createClient(); const { data: { user } } = await sb.auth.getUser()
      if (!user) { router.replace('/login'); return }
      const { data, error: err } = await sb.from('businesses').select('id,business_name,business_category,country,whatsapp_phone_number,business_knowledge').eq('owner_id', user.id).maybeSingle()
      if (!alive) return
      if (err) setError('تعذّر تحميل بيانات النشاط.')
      else if (!data) router.replace('/onboarding')
      else { setId(data.id); setF({ business_name: data.business_name, business_category: data.business_category || '', country: data.country || '', whatsapp_phone_number: data.whatsapp_phone_number || '', business_knowledge: data.business_knowledge || '' }) }
      setLoading(false)
    }
    load().catch(() => { if (alive) { setError('تعذّر الاتصال بقاعدة البيانات.'); setLoading(false) } })
    return () => { alive = false }
  }, [router])
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setSaved(false)
    const business = businessSchema.safeParse({ ...f, whatsapp_phone_number: normalizePhone(f.whatsapp_phone_number) })
    const knowledge = knowledgeSchema.safeParse(f.business_knowledge)
    if (!business.success) return setError(business.error.issues[0]?.message || 'راجع البيانات.')
    if (!knowledge.success) return setError(knowledge.error.issues[0]?.message || 'راجع معلومات النشاط.')
    setBusy(true)
    const { error: saveError } = await createClient().from('businesses').update({ ...business.data, business_knowledge: knowledge.data }).eq('id', id)
    setBusy(false)
    if (saveError) setError('تعذّر حفظ التغييرات. تحقق من الاتصال وقاعدة البيانات ثم أعد المحاولة.')
    else { setSaved(true); router.refresh() }
  }
  if (loading) return <div className='grid min-h-[40vh] place-items-center text-muted'><LoaderCircle className='h-6 w-6 animate-spin text-brand' /></div>
  return <div className='mx-auto max-w-4xl'><div className='mb-7'><p className='text-sm font-bold text-brand'>الإعدادات</p><h1 className='mt-1 text-3xl font-extrabold text-ink'>معلومات النشاط</h1><p className='mt-2 text-sm leading-6 text-muted'>حدّث تفاصيل نشاطك ومعرفة المساعد. النص هو المصدر الوحيد الذي يعتمد عليه في الإجابات.</p></div>
    {error && <div className='mb-5'><Notice type='error'>{error}</Notice></div>}{saved && <div className='mb-5'><Notice type='success'>تم حفظ معلومات النشاط.</Notice></div>}
    <form onSubmit={submit} className='space-y-5'><Card><CardContent className='grid gap-4 !pt-6 sm:grid-cols-2'><Field label='اسم النشاط'><Input required maxLength={120} value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} /></Field><Field label='مجال النشاط'><Input maxLength={80} value={f.business_category} onChange={(e) => setF({ ...f, business_category: e.target.value })} /></Field><Field label='الدولة'><Input maxLength={80} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></Field><Field label='رقم واتساب بصيغة دولية'><Input dir='ltr' inputMode='tel' maxLength={20} value={f.whatsapp_phone_number} onChange={(e) => setF({ ...f, whatsapp_phone_number: e.target.value })} /></Field></CardContent></Card>
      <Card><CardContent className='space-y-4 !pt-6'><div><h2 className='font-extrabold text-ink'>قاعدة معرفة المساعد</h2><p className='mt-1 text-sm leading-6 text-muted'>أضف أو صحّح الخدمات والأسعار والمواعيد والعنوان والأسئلة الشائعة. استيراد PDF يستخرج النص محلياً ولا يحتفظ بالملف.</p></div><KnowledgeEditor value={f.business_knowledge} onChange={(business_knowledge) => setF({ ...f, business_knowledge })} /></CardContent></Card>
      <div className='flex justify-end'><Button type='submit' size='lg' disabled={busy || !id}>{busy ? <LoaderCircle className='h-4 w-4 animate-spin' /> : <Save className='h-4 w-4' />}{busy ? 'جارٍ الحفظ…' : 'حفظ التغييرات'}</Button></div>
    </form></div>
}
