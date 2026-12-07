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
      <head>
        <meta httpEquiv='Content-Security-Policy' content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://zqddhzkhpgsbrrrepmcb.supabase.co wss://zqddhzkhpgsbrrrepmcb.supabase.co; form-action 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'" />
      </head>
      <body className='font-sans'>{children}</body>
    </html>
  )
}
