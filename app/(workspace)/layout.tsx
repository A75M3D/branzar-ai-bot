'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { WorkspaceShell } from '@/components/workspace-shell'
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client'
import Link from 'next/link'

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [state, setState] = useState<'loading' | 'ready' | 'unconfigured'>('loading')
  const [fullName, setFullName] = useState('حسابي')
  const [businessName, setBusinessName] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    if (!isSupabaseConfigured()) { setState('unconfigured'); return }
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!mounted) return
      if (!user) { router.replace('/login'); return }
      setFullName(user.user_metadata?.full_name || user.email || 'حسابي')
      const { data } = await supabase.from('businesses').select('business_name').eq('owner_id', user.id).maybeSingle()
      if (mounted) { setBusinessName(data?.business_name || null); setState('ready') }
    }).catch(() => mounted && setState('unconfigured'))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace('/login')
    })
    return () => { mounted = false; subscription.unsubscribe() }
  }, [router, pathname])

  if (state === 'unconfigured') return <main className='grid min-h-screen place-items-center bg-surface p-5'><section className='max-w-xl rounded-3xl border border-line bg-white p-8 text-center shadow-card'><h1 className='text-2xl font-extrabold text-ink'>إعداد قاعدة البيانات غير مكتمل</h1><p className='mt-3 leading-7 text-muted'>واجهة GitHub Pages جاهزة، لكن يلزم إعداد عنوان Supabase ومفتاح النشر العام قبل تسجيل الدخول. لا تضع مفتاح الخدمة أو مفاتيح Meta داخل الموقع.</p><Link href='/' className='mt-6 inline-flex rounded-xl bg-brand px-5 py-3 font-bold text-white'>العودة إلى الصفحة الرئيسية</Link></section></main>
  if (state !== 'ready') return <main className='grid min-h-screen place-items-center bg-surface'><div className='flex items-center gap-3 text-sm font-bold text-muted'><LoaderCircle className='h-5 w-5 animate-spin text-brand' /> جارٍ التحقق من الجلسة…</div></main>
  return <WorkspaceShell fullName={fullName} businessName={businessName}>{children}</WorkspaceShell>
}
