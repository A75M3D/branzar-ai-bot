'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Sparkles } from 'lucide-react'
import { Input, Field } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Notice } from '@/components/ui/notice'
import { KnowledgeEditor } from '@/components/knowledge-editor'
import { createClient } from '@/lib/supabase/client'
import { businessSchema, knowledgeSchema } from '@/lib/validation'
import { normalizePhone } from '@/lib/utils'

export function OnboardingForm({ ownerId, initial }: { ownerId: string; initial?: { id: string; business_name: string; business_category: string | null; country: string | null; whatsapp_phone_number: string | null; business_knowledge: string } | null }) {
  const router = useRouter()
  const [f, setF] = useState({ business_name: initial?.business_name || '', business_category: initial?.business_category || '', country: initial?.country || '', whatsapp_phone_number: initial?.whatsapp_phone_number || '', business_knowledge: initial?.business_knowledge || '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError('')
    const business = businessSchema.safeParse({ ...f, whatsapp_phone_number: normalizePhone(f.whatsapp_phone_number) })
    const knowledge = knowledgeSchema.safeParse(f.business_knowledge)
    if (!business.success) return setError(business.error.issues[0]?.message || 'راجع بيانات النشاط.')
    if (!knowledge.success) return setError(knowledge.error.issues[0]?.message || 'أضف معلومات كافية عن النشاط.')
    setBusy(true)
    try {
      const supabase = createClient()
      const payload = { ...business.data, business_knowledge: knowledge.data, onboarding_completed: true }
      const result = initial?.id
        ? await supabase.from('businesses').update(payload).eq('id', initial.id).select('id').single()
        : await supabase.from('businesses').insert({ ...payload, owner_id: ownerId }).select('id').single()
      if (result.error) throw result.error
      router.replace('/dashboard'); router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر حفظ البيانات. تحقق من إعداد قاعدة البيانات ثم حاول مجدداً.')
    } finally { setBusy(false) }
  }
  return <form onSubmit={submit} className='space-y-6'>
    {error && <Notice type='error'>{error}</Notice>}
    <Card><CardContent className='space-y-5 !pt-6'>
      <div className='flex items-start gap-3 border-b border-line pb-4'><span className='grid h-10 w-10 place-items-center rounded-xl bg-brand-light text-brand'><Sparkles className='h-5 w-5' /></span><div><h2 className='font-extrabold'>عرّف نشاطك التجاري</h2><p className='mt-1 text-sm text-muted'>لن يستخدم المساعد إلا المعلومات التي تحفظها هنا.</p></div></div>
      <div className='grid gap-4 sm:grid-cols-2'>
        <Field label='اسم النشاط'><Input required maxLength={120} value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} placeholder='مثال: عيادة النور' /></Field>
        <Field label='مجال النشاط'><Input maxLength={80} value={f.business_category} onChange={(e) => setF({ ...f, business_category: e.target.value })} placeholder='مثال: عيادة طبية' /></Field>
        <Field label='الدولة'><Input maxLength={80} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} placeholder='مثال: السودان' /></Field>
        <Field label='رقم واتساب للنشاط' hint='اكتبه بصيغة دولية مع مفتاح الدولة، مثل ‎+249912345678‎'><Input required dir='ltr' inputMode='tel' maxLength={20} value={f.whatsapp_phone_number} onChange={(e) => setF({ ...f, whatsapp_phone_number: e.target.value })} placeholder='+249912345678' /></Field>
      </div>
    </CardContent></Card>
    <Card><CardContent className='space-y-4 !pt-6'><div><h2 className='font-extrabold'>ماذا ينبغي أن يعرف المساعد؟</h2><p className='mt-1 text-sm leading-6 text-muted'>أضف الخدمات والأسعار وساعات العمل والعنوان والأسئلة المتكررة. حدّث هذه المعلومات في أي وقت.</p></div><KnowledgeEditor value={f.business_knowledge} onChange={(business_knowledge) => setF({ ...f, business_knowledge })} /></CardContent></Card>
    <div className='flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between'><p className='text-xs leading-5 text-muted'>يمكنك تعديل أو إضافة المعلومات لاحقاً من إعدادات النشاط.</p><Button type='submit' size='lg' disabled={busy}>{busy && <Loader2 className='h-4 w-4 animate-spin' />}{busy ? 'جارٍ الحفظ…' : 'حفظ ومتابعة'}</Button></div>
  </form>
}
