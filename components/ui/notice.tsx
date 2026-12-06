import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Notice({ type = 'info', children }: { type?: 'error' | 'success' | 'info'; children: React.ReactNode }) {
  const styles = {
    error: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    info: 'border-brand/20 bg-brand-light text-brand-deep',
  }[type]
  const Icon = type === 'error' ? AlertCircle : type === 'success' ? CheckCircle2 : Info
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={cn('flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-6', styles)}>
      <Icon className='mt-0.5 h-4 w-4 shrink-0' />
      <div>{children}</div>
    </div>
  )
}
