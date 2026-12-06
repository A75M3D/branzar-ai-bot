import type { Metadata, Viewport } from 'next'
import { Tajawal } from 'next/font/google'
import './globals.css'

const tajawal = Tajawal({
  subsets: ['arabic', 'latin'],
  weight: ['300', '400', '500', '700', '800'],
  variable: '--font-tajawal',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'BranZar AI Bot | مساعدك الذكي على واتساب',
  description: 'مساعد ذكي يرد تلقائياً على عملائك في واتساب بالاعتماد على معلومات نشاطك فقط.',
}

export const viewport: Viewport = { themeColor: '#1769E0', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='ar' dir='rtl' className={tajawal.variable}>
      <body className='font-sans'>{children}</body>
    </html>
  )
}
