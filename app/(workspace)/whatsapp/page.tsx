'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle2, ExternalLink, LoaderCircle, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { isConnected, type Business } from '@/lib/types'
import { Card, CardContent } from '@/components/ui/card'

export default function WhatsAppPage() {
  const router = useRouter()
  const [business, setBusiness] = useState<Business | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    async function load() {
      const sb = createClient(); const { data: { user } } = await sb.auth.getUser()
      if (!user) { router.replace('/login'); return }
      const { data, error: err } = await sb.from('businesses').select('*').eq('owner_id', user.id).maybeSingle()
      if (!alive) return
      if (err) setError('تعذّر قراءة حالة الاتصال.')
      else if (!data) router.replace('/onboarding')
      else setBusiness(data as Business)
      setLoading(false)
    }
    load().catch(() => { if (alive) { setError('تعذّر الاتصال بقاعدة البيانات.'); setLoading(false) } })
    return () => { alive = false }
  }, [router])
  if (loading) return <div className='grid min-h-[40vh] place-items-center'><LoaderCircle className='h-6 w-6 animate-spin text-brand' /></div>
  const connected = business ? isConnected(business) : false
  return <div className='mx-auto max-w-3xl'><div className='mb-7'><p className='text-sm font-bold text-brand'>القنوات</p><h1 className='mt-1 text-3xl font-extrabold text-ink'>ربط WhatsApp Business</h1><p className='mt-2 text-sm leading-6 text-muted'>نستخدم WhatsApp Cloud API الرسمي من Meta. لن نعلن أن الرقم متصل حتى يكتمل التحقق من الخادم.</p></div>
    {error && <p role='alert' className='mb-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900'>{error}</p>}
    <Card><CardContent className='!pt-6'><div className='flex items-start gap-4'><span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${connected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{connected ? <CheckCircle2 className='h-6 w-6' /> : <ShieldCheck className='h-6 w-6' />}</span><div><h2 className='text-xl font-extrabold'>{connected ? 'الرقم متصل ومتحقق' : 'لم يكتمل ربط الرقم بعد'}</h2><p className='mt-2 text-sm leading-7 text-muted'>{connected ? `رقم النشاط: ${business?.whatsapp_phone_number || '—'}` : 'حالة الاتصال: غير متصل. إضافة رقم في إعدادات النشاط وحدها لا تكفي؛ يجب إتمام الربط والتحقق من Meta عبر إعداد خادمي آمن.'}</p></div></div>
      <div className='mt-6 rounded-2xl border border-line bg-surface p-5'><h3 className='font-extrabold text-ink'>خطوات إكمال الربط</h3><ol className='mt-3 list-inside list-decimal space-y-2 text-sm leading-7 text-muted'><li>أنشئ تطبيق Meta للأعمال وفعّل WhatsApp Cloud API.</li><li>أضف رقم الهاتف إلى WhatsApp Business Account وأكمل التحقق لدى Meta.</li><li>أضف أسرار Meta إلى وظيفة Supabase على الخادم، واضبط عنوان webhook والتحقق.</li><li>تُحفظ معرّفات الرقم وWABA بعد التحقق من الخادم فقط؛ بعدها يتاح تفعيل المساعد.</li></ol><a className='mt-4 inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline' href='https://developers.facebook.com/docs/whatsapp/cloud-api' target='_blank' rel='noreferrer'>وثائق Meta الرسمية <ExternalLink className='h-4 w-4' /></a></div>
      <div className='mt-5 flex flex-col gap-3 sm:flex-row'><Link href='/settings/business' className='inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-bold text-ink hover:bg-brand-light'>مراجعة رقم النشاط <ArrowLeft className='h-4 w-4' /></Link><p className='self-center text-xs leading-5 text-muted'>الربط التلقائي المضمن عبر OAuth يحتاج إعداد Meta App ورموزاً سرية لم تُتح بعد.</p></div>
    </CardContent></Card>
  </div>
}
