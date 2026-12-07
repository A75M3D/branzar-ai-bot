import Link from 'next/link'
import { ArrowLeft, Bot, Check, MessageCircle, ShieldCheck, Sparkles, Upload, Zap } from 'lucide-react'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'

const features = [
  { icon: Upload, title: 'معرفتك هي المصدر', text: 'أضف معلومات نشاطك كنص أو استخرجها من ملف PDF. المساعد يجيب بما زودته به فقط.' },
  { icon: ShieldCheck, title: 'خصوصية لكل نشاط', text: 'بيانات كل حساب معزولة بسياسات قاعدة البيانات، ولا نخلط محادثات عملائك.' },
  { icon: Zap, title: 'ردود تعمل تلقائياً', text: 'عند اكتمال ربط WhatsApp الرسمي، يستقبل المساعد رسائل العملاء ويرد وفق إعداداتك.' },
]

export default function HomePage() {
  return (
    <main className='min-h-screen overflow-hidden bg-white'>
      <header className='relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8'>
        <Logo />
        <nav className='flex items-center gap-2 sm:gap-3'>
          <Link href='/login' className='rounded-xl px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-brand-light'>تسجيل الدخول</Link>
          <Button asChild size='sm'><Link href='/register'>ابدأ مجاناً <ArrowLeft className='h-4 w-4' /></Link></Button>
        </nav>
      </header>

      <section className='relative isolate mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 sm:pb-28 lg:grid-cols-[1.05fr_.95fr] lg:pt-20'>
        <div className='bg-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px]' />
        <div className='max-w-2xl'>
          <div className='mb-6 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-light px-3.5 py-2 text-sm font-bold text-brand-deep'>
            <Sparkles className='h-4 w-4' /> مساعد واتساب يفهم نشاطك
          </div>
          <h1 className='text-4xl font-extrabold leading-[1.25] tracking-tight text-ink sm:text-5xl lg:text-[3.6rem]'>خدمة عملائك على واتساب، <span className='text-brand'>حتى وأنت مشغول</span></h1>
          <p className='mt-6 max-w-xl text-lg leading-8 text-muted'>درّب مساعدك على معلومات نشاطك مرة واحدة. يجيب عن الأسئلة المتكررة تلقائياً، بوضوح وبناءً على بياناتك فقط.</p>
          <div className='mt-8 flex flex-col gap-3 sm:flex-row'>
            <Button asChild size='lg'><Link href='/register'>أنشئ حسابك الآن <ArrowLeft className='h-5 w-5' /></Link></Button>
            <Button asChild variant='outline' size='lg'><Link href='#how-it-works'>اكتشف كيف يعمل</Link></Button>
          </div>
          <div className='mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted'>
            {['إعداد واضح', 'معلوماتك تحت سيطرتك', 'لا متجر ولا تعقيد'].map((item) => <span key={item} className='inline-flex items-center gap-1.5'><Check className='h-4 w-4 text-emerald-600' />{item}</span>)}
          </div>
        </div>

        <div className='relative mx-auto w-full max-w-[490px]'>
          <div className='absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-brand/15 via-blue-50 to-white blur-xl' />
          <div className='relative rounded-[1.8rem] border border-line bg-white p-4 shadow-[0_24px_80px_-28px_rgba(23,105,224,.35)] sm:p-6'>
            <div className='mb-5 flex items-center justify-between border-b border-line pb-4'>
              <div className='flex items-center gap-3'>
                <div className='grid h-11 w-11 place-items-center rounded-2xl bg-brand-light text-brand'><Bot className='h-6 w-6' /></div>
                <div><p className='font-extrabold text-ink'>مساعد نشاطك</p><p className='mt-0.5 text-xs text-muted'>معاينة توضيحية</p></div>
              </div>
              <span className='rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700'>يتطلب ربط واتساب</span>
            </div>
            <div className='space-y-4 rounded-2xl bg-surface p-4 sm:p-5'>
              <div className='max-w-[88%] rounded-2xl rounded-tr-sm bg-white p-4 text-sm leading-7 text-ink shadow-sm'>السلام عليكم، ممكن أعرف مواعيد العمل؟</div>
              <div className='mr-auto max-w-[88%] rounded-2xl rounded-tl-sm bg-brand p-4 text-sm leading-7 text-white shadow-sm'>وعليكم السلام. نفتح من الأحد إلى الخميس، من ٩ صباحاً حتى ٥ مساءً. يسعدنا خدمتك!</div>
              <p className='text-center text-[11px] text-muted'>مثال واجهة فقط — لا توجد محادثة فعلية في هذه المعاينة</p>
            </div>
            <div className='mt-4 flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted'><span className='flex-1'>اكتب رسالتك…</span><span className='grid h-9 w-9 place-items-center rounded-lg bg-brand text-white'><MessageCircle className='h-4 w-4' /></span></div>
          </div>
        </div>
      </section>

      <section id='how-it-works' className='border-y border-line bg-surface/70 py-16 sm:py-20'>
        <div className='mx-auto max-w-7xl px-5 sm:px-8'>
          <div className='mx-auto mb-10 max-w-2xl text-center'><p className='text-sm font-extrabold text-brand'>بسيط من البداية</p><h2 className='mt-3 text-3xl font-extrabold text-ink sm:text-4xl'>مساعدك، على طريقتك</h2><p className='mt-3 leading-7 text-muted'>أنت تحدد ما يعرفه، وكيف يرد، ومتى يبدأ العمل.</p></div>
          <div className='grid gap-5 md:grid-cols-3'>{features.map(({ icon: Icon, title, text }, i) => <article key={title} className='rounded-2xl border border-line bg-white p-6 shadow-card'><div className='mb-5 flex items-center justify-between'><span className='grid h-12 w-12 place-items-center rounded-2xl bg-brand-light text-brand'><Icon className='h-6 w-6' /></span><span className='text-sm font-extrabold text-brand/60'>0{i + 1}</span></div><h3 className='text-lg font-extrabold text-ink'>{title}</h3><p className='mt-2 text-sm leading-7 text-muted'>{text}</p></article>)}</div>
        </div>
      </section>

      <footer className='mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8'><Logo /><div className='flex flex-col gap-2 sm:items-end'><p>© {new Date().getFullYear()} BranZar AI Bot — مساعدك الذكي على واتساب</p><a href='https://wa.me/249908280115' target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-2 font-bold text-brand hover:underline'><MessageCircle className='h-4 w-4' /> الدعم عبر WhatsApp: ‎+249 908 280 115</a></div></footer>
    </main>
  )
}
