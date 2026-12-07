'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Bot, Building2, ChevronDown, LayoutDashboard, LogOut, Menu, MessageCircle, Settings2, UserRound, X } from 'lucide-react'
import { Logo } from '@/components/logo'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

const links = [
  { href: '/dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { href: '/conversations', label: 'المحادثات', icon: MessageCircle },
  { href: '/settings/business', label: 'معلومات النشاط', icon: Building2 },
  { href: '/settings/assistant', label: 'إعدادات المساعد', icon: Bot },
  { href: '/whatsapp', label: 'ربط واتساب', icon: MessageCircle },
  { href: '/account', label: 'الحساب', icon: UserRound },
]

export function WorkspaceShell({ children, fullName, businessName }: { children: React.ReactNode; fullName: string; businessName: string | null }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  async function signOut() {
    setBusy(true)
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }
  const nav = <>
    <div className='flex h-[78px] items-center px-6'><Logo /></div>
    <div className='mx-4 mb-5 rounded-2xl bg-brand-light/75 px-4 py-3'><p className='text-[11px] font-bold text-brand-deep/70'>مساحة العمل</p><p className='mt-1 truncate text-sm font-extrabold text-ink'>{businessName || 'أكمل إعداد نشاطك'}</p></div>
    <nav aria-label='القائمة الرئيسية' className='space-y-1 px-3'>{links.map(({ href, label, icon: Icon }) => {
      const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href + '/'))
      return <Link key={href} href={href} onClick={() => setOpen(false)} className={cn('flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold transition', active ? 'bg-brand text-white shadow-soft' : 'text-muted hover:bg-brand-light hover:text-brand-deep')}><Icon className='h-[18px] w-[18px]' />{label}</Link>
    })}</nav>
    <div className='mt-auto border-t border-line p-4'><div className='mb-3 flex items-center gap-3 rounded-xl px-2 py-2'><div className='grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-light text-sm font-extrabold text-brand'>{fullName.trim().slice(0, 1)}</div><div className='min-w-0'><p className='truncate text-sm font-bold text-ink'>{fullName}</p><p className='text-xs text-muted'>حساب BranZar</p></div></div><a href='https://wa.me/249908280115' target='_blank' rel='noopener noreferrer' className='mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-brand transition hover:bg-brand-light'><MessageCircle className='h-4 w-4' /><span>الدعم: +249 908 280 115</span></a><button type='button' disabled={busy} onClick={signOut} className='flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-muted transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50'><LogOut className='h-4 w-4' />{busy ? 'جارٍ الخروج…' : 'تسجيل الخروج'}</button></div>
  </>

  return <div className='min-h-screen bg-surface'>
    <aside className='fixed inset-y-0 right-0 z-30 hidden w-[260px] flex-col border-l border-line bg-white lg:flex'>{nav}</aside>
    {open && <div className='fixed inset-0 z-40 bg-ink/30 lg:hidden' onClick={() => setOpen(false)}><aside className='flex h-full w-[280px] flex-col bg-white shadow-2xl' onClick={(e) => e.stopPropagation()}>{nav}</aside></div>}
    <div className='lg:pr-[260px]'>
      <header className='sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur sm:px-7'>
        <button type='button' onClick={() => setOpen(true)} aria-label='فتح القائمة' className='grid h-10 w-10 place-items-center rounded-xl text-ink hover:bg-brand-light lg:hidden'>{open ? <X className='h-5 w-5' /> : <Menu className='h-5 w-5' />}</button>
        <div className='hidden items-center gap-2 text-sm text-muted sm:flex'><span className='font-bold text-ink'>{businessName || 'مساحة عملك'}</span><ChevronDown className='h-4 w-4' /></div>
        <div className='flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-muted'><span className='h-2 w-2 rounded-full bg-emerald-500' /> الحساب نشط</div>
        <div className='lg:hidden'><Logo /></div>
      </header>
      <main className='mx-auto w-full max-w-7xl px-4 py-7 sm:px-7 sm:py-9'>{children}</main>
    </div>
  </div>
}
