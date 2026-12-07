import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Logo({ className, href }: { className?: string; href?: string }) {
  return (
    <Link href={href ?? '/'} className={cn('inline-flex items-center gap-2.5', className)}>
      <span className='grid h-9 w-9 place-items-center rounded-xl bg-brand text-white shadow-soft'>
        <svg viewBox='0 0 24 24' className='h-5 w-5' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'>
          <path d='M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z' />
          <path d='M9 11.5h6M9 14.5h3.5' />
        </svg>
      </span>
      <span dir='ltr' className='text-lg font-extrabold tracking-tight text-ink'>
        BranZar <span className='text-brand'>AI Bot</span>
      </span>
    </Link>
  )
}
