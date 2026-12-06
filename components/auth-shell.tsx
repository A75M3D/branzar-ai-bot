import { Logo } from '@/components/logo'

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <main className='relative flex min-h-screen flex-col items-center justify-center px-4 py-10'>
      <div className='bg-grid pointer-events-none absolute inset-x-0 top-0 h-[420px]' aria-hidden='true' />
      <div className='relative w-full max-w-md'>
        <div className='mb-8 flex justify-center'>
          <Logo />
        </div>
        <div className='rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-8'>
          <h1 className='text-2xl font-extrabold'>{title}</h1>
          <p className='mb-6 mt-1.5 text-sm leading-6 text-muted'>{subtitle}</p>
          {children}
        </div>
      </div>
    </main>
  )
}
