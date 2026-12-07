'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Bot, Building2, LoaderCircle, MessageCircle, MessagesSquare, ShieldCheck } from 'lucide-react'
import { isConnected, type Business, type Conversation } from '@/lib/types'
import { formatDateTime } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AssistantToggle } from '@/components/assistant-toggle'

export default function DashboardPage() {
  const router = useRouter()
  const [business, setBusiness] = useState<Business | null>(null)
  const [stats, setStats] = useState<{ incoming: number | null; outgoing: number | null; conversations: number | null }>({ incoming: null, outgoing: null, conversations: null })
  const [recent, setRecent] = useState<Conversation[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    async function load() {
      const sb = createClient()
      const { data: { user } } = await sb.auth.getUser()
      if (!user) { router.replace('/login'); return }
      const { data: biz, error: bizError } = await sb.from('businesses').select('*').eq('owner_id', user.id).maybeSingle()
      if (!alive) return
      if (bizError) { setError('تعذّر تحميل النشاط. تأكد من تشغيل مهاجرات Supabase.'); setLoading(false); return }
      if (!biz?.onboarding_completed) { router.replace('/onboarding'); return }
      setBusiness(biz as Business)
      const [incoming, outgoing, convs, latest] = await Promise.all([
        sb.from('messages').select('id', { count: 'exact', head: true }).eq('business_id', biz.id).eq('direction', 'incoming'),
        sb.from('messages').select('id', { count: 'exact', head: true }).eq('business_id', biz.id).eq('direction', 'outgoing'),
        sb.from('conversations').select('id', { count: 'exact', head: true }).eq('business_id', biz.id),
        sb.from('conversations').select('id,business_id,customer_phone,last_message,last_message_at,created_at').eq('business_id', biz.id).order('last_message_at', { ascending: false }).limit(5),
      ])
      if (!alive) return
      setStats({ incoming: incoming.error ? null : incoming.count, outgoing: outgoing.error ? null : outgoing.count, conversations: convs.error ? null : convs.count })
      if (!latest.error) setRecent((latest.data ?? []) as Conversation[])
      setLoading(false)
    }
    load().catch(() => { if (alive) { setError('تعذّر الاتصال بقاعدة البيانات.'); setLoading(false) } })
    return () => { alive = false }
  }, [router])
  if (loading) return <div className='grid min-h-[50vh] place-items-center text-sm font-bold text-muted'><span className='flex items-center gap-3'><LoaderCircle className='h-5 w-5 animate-spin text-brand' /> جارٍ تحميل لوحة التحكم…</span></div>
  if (error || !business) return <p role='alert' className='rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-900'>{error || 'لم يتم إعداد نشاط بعد.'}</p>
  const connected = isConnected(business)
  const cards = [
    { label: 'الرسائل الواردة', value: stats.incoming, icon: MessageCircle, color: 'bg-sky-50 text-sky-700' },
    { label: 'الردود الآلية', value: stats.outgoing, icon: Bot, color: 'bg-violet-50 text-violet-700' },
    { label: 'المحادثات', value: stats.conversations, icon: MessagesSquare, color: 'bg-emerald-50 text-emerald-700' },
  ]
  return <div className='space-y-7'>
    <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'><div><p className='text-sm font-bold text-brand'>مساحة عملك</p><h1 className='mt-1 text-3xl font-extrabold text-ink'>مرحباً، {business.business_name}</h1><p className='mt-2 text-sm text-muted'>إليك نظرة حقيقية على نشاط مساعدك.</p></div><Button asChild variant='outline'><Link href='/settings/business'>تعديل معلومات النشاط <ArrowLeft className='h-4 w-4' /></Link></Button></div>
    <div className='grid gap-4 md:grid-cols-3'>{cards.map(({ label, value, icon: Icon, color }) => <Card key={label}><CardContent className='flex items-center justify-between !pt-5'><div><p className='text-sm font-bold text-muted'>{label}</p><p className='mt-2 text-3xl font-extrabold text-ink'>{value === null ? 'غير متاح' : (value ?? 0).toLocaleString('ar')}</p></div><span className={`grid h-12 w-12 place-items-center rounded-2xl ${color}`}><Icon className='h-6 w-6' /></span></CardContent></Card>)}</div>
    <div className='grid gap-5 xl:grid-cols-[1.2fr_.8fr]'>
      <Card><div className='flex items-center justify-between px-5 pt-5 sm:px-6'><div><h2 className='text-lg font-extrabold'>آخر المحادثات</h2><p className='mt-1 text-sm text-muted'>الرسائل المسجلة من العملاء</p></div><Link href='/conversations' className='text-sm font-bold text-brand hover:underline'>عرض الكل</Link></div><CardContent className='!pt-4'>
        {recent.length ? <div className='divide-y divide-line'>{recent.map((c) => <Link key={c.id} href='/conversations' className='flex items-center gap-3 py-4 first:pt-1 last:pb-1 hover:bg-surface'><span className='grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light text-brand'><MessageCircle className='h-5 w-5' /></span><span className='min-w-0 flex-1'><span className='block text-sm font-bold text-ink' dir='ltr'>{c.customer_phone}</span><span className='mt-1 block truncate text-xs text-muted'>{c.last_message || 'لا توجد رسالة نصية'}</span></span><span className='whitespace-nowrap text-[11px] text-muted'>{formatDateTime(c.last_message_at)}</span></Link>)}</div> : <div className='rounded-2xl bg-surface px-5 py-8 text-center'><span className='mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-brand shadow-card'><MessagesSquare className='h-6 w-6' /></span><p className='mt-3 font-bold text-ink'>لا توجد محادثات بعد</p><p className='mt-1 text-sm text-muted'>ستظهر الرسائل هنا بعد توصيل رقم واتسابك الرسمي.</p></div>}
      </CardContent></Card>
      <Card><div className='px-5 pt-5 sm:px-6'><h2 className='text-lg font-extrabold'>حالة المساعد</h2><p className='mt-1 text-sm text-muted'>لا يتم عرض اتصال أو نشاط غير متحقق منه.</p></div><CardContent className='space-y-4 !pt-4'>
        <div className='flex items-start gap-3 rounded-xl border border-line p-4'><span className={`mt-0.5 grid h-9 w-9 place-items-center rounded-xl ${connected ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}><ShieldCheck className='h-5 w-5' /></span><div className='min-w-0 flex-1'><p className='font-bold text-ink'>واتساب الرسمي</p><p className='mt-1 text-sm text-muted'>{connected ? `متصل ومتحقق · ${business.whatsapp_phone_number || ''}` : 'غير متصل — يلزم إكمال الربط الرسمي'}</p><Link href='/whatsapp' className='mt-2 inline-block text-sm font-bold text-brand hover:underline'>{connected ? 'عرض حالة الربط' : 'متابعة الربط'}</Link></div></div>
        <AssistantToggle businessId={business.id} active={business.assistant_active} connected={connected} hasKnowledge={Boolean(business.business_knowledge?.trim())} />
        <div className='rounded-xl bg-brand-light/70 p-4'><div className='flex items-center gap-2 text-sm font-extrabold text-brand-deep'><Building2 className='h-4 w-4' /> معلومات النشاط</div><p className='mt-2 line-clamp-3 text-sm leading-6 text-ink'>{business.business_knowledge ? `${business.business_knowledge.slice(0, 180)}${business.business_knowledge.length > 180 ? '…' : ''}` : 'أضف معلومات واضحة حتى يعرف المساعد ما يمكنه الإجابة عنه.'}</p><Link href='/settings/business' className='mt-2 inline-block text-sm font-bold text-brand hover:underline'>مراجعة المعرفة</Link></div>
      </CardContent></Card>
    </div>
  </div>
}
