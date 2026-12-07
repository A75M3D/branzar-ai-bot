'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { createClient, publicPath } from '@/lib/supabase/client'

function CallbackContent() {
  const router = useRouter()
  const params = useSearchParams()
  const [error, setError] = useState(false)
  useEffect(() => {
    let alive = true
    const code = params.get('code')
    const requested = params.get('next') || '/dashboard'
    const next = requested.startsWith('/') && !requested.startsWith('//') ? requested : '/dashboard'
    if (!code) { setError(true); return }
    createClient().auth.exchangeCodeForSession(code).then(({ error: authError }) => {
      if (!alive) return
      if (authError) setError(true)
      else router.replace(next)
    }).catch(() => alive && setError(true))
    return () => { alive = false }
  }, [params, router])
  if (error) return <div className='text-center'><h1 className='text-2xl font-extrabold text-ink'>تعذّر تأكيد الرابط</h1><p className='mt-3 text-sm leading-6 text-muted'>قد يكون الرابط منتهي الصلاحية أو أن إعداد عنوان الموقع في Supabase غير مكتمل.</p><a href={publicPath('/login')} className='mt-5 inline-flex rounded-xl bg-brand px-5 py-3 font-bold text-white'>العودة إلى تسجيل الدخول</a></div>
  return <div className='flex items-center justify-center gap-3 text-sm font-bold text-muted'><LoaderCircle className='h-5 w-5 animate-spin text-brand' /> جارٍ تأكيد حسابك…</div>
}

export default function AuthCallbackPage() {
  return <main className='grid min-h-screen place-items-center bg-surface p-5'><div className='w-full max-w-md rounded-3xl border border-line bg-white p-8 shadow-card'><Suspense fallback={<p className='text-center text-muted'>جارٍ التحميل…</p>}><CallbackContent /></Suspense></div></main>
}
