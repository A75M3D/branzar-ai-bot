import { AuthShell } from '@/components/auth-shell'
import { LoginForm } from '@/components/auth-forms'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const sp = await searchParams
  return (
    <AuthShell title='مرحباً بعودتك' subtitle='سجّل دخولك لإدارة مساعدك الذكي على واتساب'>
      <LoginForm authError={sp.error === 'auth'} />
    </AuthShell>
  )
}
