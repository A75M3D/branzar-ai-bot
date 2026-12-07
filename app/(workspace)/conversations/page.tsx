'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LoaderCircle, MessageCircle, MessagesSquare } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils'
import type { Conversation, Message } from '@/lib/types'
import { Card, CardContent } from '@/components/ui/card'

export default function ConversationsPage() {
  const router = useRouter()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selected, setSelected] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    async function load() {
      const sb = createClient(); const { data: { user } } = await sb.auth.getUser()
      if (!user) { router.replace('/login'); return }
      const { data: biz, error: bizError } = await sb.from('businesses').select('id').eq('owner_id', user.id).maybeSingle()
      if (!alive) return
      if (bizError) { setError('تعذّر تحميل النشاط.'); setLoading(false); return }
      if (!biz) { router.replace('/onboarding'); return }
      const { data, error: convError } = await sb.from('conversations').select('id,business_id,customer_phone,last_message,last_message_at,created_at').eq('business_id', biz.id).order('last_message_at', { ascending: false }).limit(100)
      if (!alive) return
      if (convError) setError('تعذّر تحميل المحادثات.')
      else { const list = (data ?? []) as Conversation[]; setConversations(list); if (list[0]) void selectConversation(list[0], alive) }
      setLoading(false)
    }
    async function selectConversation(c: Conversation, alive: boolean) {
      setSelected(c); setMessages([])
      const { data, error: msgError } = await createClient().from('messages').select('id,conversation_id,direction,message_text,created_at').eq('business_id', c.business_id).eq('conversation_id', c.id).order('created_at', { ascending: true }).limit(200)
      if (!alive) return
      if (msgError) setError('تعذّر تحميل الرسائل.')
      else setMessages((data ?? []) as Message[])
    }
    load().catch(() => { if (alive) { setError('تعذّر الاتصال بقاعدة البيانات.'); setLoading(false) } })
    return () => { alive = false }
  }, [router])
  async function open(c: Conversation) {
    setSelected(c); setMessages([]); setError('')
    const { data, error: msgError } = await createClient().from('messages').select('id,conversation_id,direction,message_text,created_at').eq('business_id', c.business_id).eq('conversation_id', c.id).order('created_at', { ascending: true }).limit(200)
    if (msgError) setError('تعذّر تحميل سجل المحادثة.')
    else setMessages((data ?? []) as Message[])
  }
  if (loading) return <div className='grid min-h-[40vh] place-items-center'><LoaderCircle className='h-6 w-6 animate-spin text-brand' /></div>
  return <div><div className='mb-7'><p className='text-sm font-bold text-brand'>خدمة العملاء</p><h1 className='mt-1 text-3xl font-extrabold text-ink'>المحادثات</h1><p className='mt-2 text-sm text-muted'>عرض للقراءة فقط للمراسلات المحفوظة عبر WhatsApp.</p></div>{error && <p role='alert' className='mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900'>{error}</p>}
    <div className='grid min-h-[520px] overflow-hidden rounded-2xl border border-line bg-white shadow-card md:grid-cols-[300px_1fr]'>
      <aside className='border-b border-line md:border-b-0 md:border-l'><div className='border-b border-line p-4 font-extrabold'>العملاء ({conversations.length.toLocaleString('ar')})</div><div className='max-h-[520px] overflow-y-auto'>{conversations.length ? conversations.map((c) => <button key={c.id} onClick={() => void open(c)} className={`flex w-full items-center gap-3 border-b border-line px-4 py-4 text-right transition hover:bg-surface ${selected?.id === c.id ? 'bg-brand-light/70' : ''}`}><span className='grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-light text-brand'><MessageCircle className='h-5 w-5' /></span><span className='min-w-0 flex-1'><span className='block text-sm font-bold text-ink' dir='ltr'>{c.customer_phone}</span><span className='mt-1 block truncate text-xs text-muted'>{c.last_message || '—'}</span><span className='mt-1 block text-[10px] text-muted'>{formatDateTime(c.last_message_at)}</span></span></button>) : <p className='p-6 text-center text-sm leading-6 text-muted'>لا توجد محادثات محفوظة. ستظهر الرسائل الواردة بعد اكتمال إعداد الخدمة.</p>}</div></aside>
      <section className='flex min-h-[420px] flex-col'><div className='flex items-center gap-3 border-b border-line p-4'>{selected ? <><span className='grid h-10 w-10 place-items-center rounded-full bg-brand-light text-brand'><MessageCircle className='h-5 w-5' /></span><div><p className='font-bold text-ink' dir='ltr'>{selected.customer_phone}</p><p className='text-xs text-muted'>{messages.length} رسالة معروضة</p></div></> : <div className='font-bold text-muted'>اختر محادثة لعرضها</div>}</div><div className='flex-1 space-y-3 overflow-y-auto bg-surface/70 p-4 sm:p-6'>{selected && messages.length ? messages.map((m) => <div key={m.id} className={`flex ${m.direction === 'outgoing' ? 'justify-start' : 'justify-end'}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm ${m.direction === 'outgoing' ? 'rounded-tr-sm bg-brand text-white' : 'rounded-tl-sm bg-white text-ink'}`}><p className='whitespace-pre-wrap' dir='auto'>{m.message_text}</p><p className={`mt-1 text-[10px] ${m.direction === 'outgoing' ? 'text-white/70' : 'text-muted'}`}>{formatDateTime(m.created_at)}</p></div></div>) : selected ? <div className='grid h-full place-items-center text-center text-sm text-muted'><span><MessagesSquare className='mx-auto mb-2 h-8 w-8 text-brand/60' />لا توجد رسائل نصية لهذه المحادثة.</span></div> : <div className='grid h-full place-items-center text-sm text-muted'><MessagesSquare className='ml-2 inline h-5 w-5' />ستظهر الرسائل هنا بعد وصولها.</div>}</div></section>
    </div>
  </div>
}
