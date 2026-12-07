'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LoaderCircle } from 'lucide-react'
import { OnboardingForm } from '@/components/onboarding-form'
import { createClient } from '@/lib/supabase/client'

export default function OnboardingPage() {
  const router = useRouter()
  const [ownerId, setOwnerId] = useState('')
  const [initial, setInitial] = useState<null | { id: string; business_name: string; business_category: string | null; country: string | null; whatsapp_phone_number: string | null; business_knowledge: string }>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user }, error: authError }) => {
      if (!alive) return
      if (authError || !user) { router.replace('/login'); return }
      setOwnerId(user.id)
      const { data, error: dbError } = await supabase.from('businesses').select('id,business_name,business_category,country,whatsapp_phone_number,business_knowledge,onboarding_completed').eq('owner_id', user.id).maybeSingle()
      if (!alive) return
      if (dbError) setError('تعذّر قراءة بيانات النشاط. تحقق من تطبيق قاعدة البيانات وسياسات الوصول.')
      else if (data?.onboarding_completed) router.replace('/dashboard')
      else setInitial(data)
      setReady(true)
    }).catch(() => { if (alive) { setError('تعذّر الاتصال بقاعدة البيانات.'); setReady(true) } })
    return () => { alive = false }
  }, [router])
  if (!ready) return <div className='grid min-h-[55vh] place-items-center text-sm font-bold text-muted'><span className='flex items-center gap-3'><LoaderCircle className='h-5 w-5 animate-spin text-brand' /> جارٍ تحميل بياناتك…</span></div>
  return <div className='mx-auto max-w-4xl'><div className='mb-7'><p className='text-sm font-extrabold text-brand'>الخطوة ١ من ٢</p><h1 className='mt-2 text-3xl font-extrabold text-ink'>لنبدأ بإعداد مساعدك</h1><p className='mt-2 max-w-2xl leading-7 text-muted'>أدخل معلومات نشاطك. بعد ذلك يمكنك إتمام ربط واتساب الرسمي والتحقق منه قبل تفعيل الردود الآلية.</p></div>{error && <p role='alert' className='mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700'>{error}</p>}{ownerId && <OnboardingForm ownerId={ownerId} initial={initial} />}</div>
}
