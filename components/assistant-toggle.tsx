'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Power } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Switch } from '@/components/ui/switch'
import { Notice } from '@/components/ui/notice'

export function AssistantToggle({ businessId, active, connected, hasKnowledge }: { businessId: string; active: boolean; connected: boolean; hasKnowledge: boolean }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const allowed = connected && hasKnowledge
  async function change(next: boolean) {
    if (next && !allowed) return
    setError(''); setBusy(true)
    const { error } = await createClient().from('businesses').update({ assistant_active: next }).eq('id', businessId)
    setBusy(false)
    if (error) { setError('تعذّر تحديث الحالة. تأكد من اكتمال الربط ومهاجرات قاعدة البيانات.'); return }
    router.refresh()
  }
  return <div className='space-y-3 rounded-xl border border-line p-4'><div className='flex items-center gap-3'><span className={`grid h-9 w-9 place-items-center rounded-xl ${active ? 'bg-emerald-50 text-emerald-700' : 'bg-surface text-muted'}`}>{busy ? <Loader2 className='h-4 w-4 animate-spin' /> : <Power className='h-4 w-4' />}</span><div className='min-w-0 flex-1'><p className='font-bold text-ink'>الرد الآلي</p><p className='text-xs text-muted'>{active ? 'المساعد مفعّل' : 'المساعد متوقف'}</p></div><Switch checked={active} disabled={busy || (!allowed && !active)} onCheckedChange={change} aria-label='تفعيل المساعد الآلي' /></div>{!allowed && !active && <p className='text-xs leading-5 text-muted'>يتاح التفعيل بعد التحقق من واتساب وإضافة معلومات النشاط.</p>}{error && <Notice type='error'>{error}</Notice>}</div>
}
