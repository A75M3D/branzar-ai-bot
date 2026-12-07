import { AuthShell } from '@/components/auth-shell'
import { LoginForm } from '@/components/auth-forms'

export default function LoginPage() {
  return <AuthShell title='مرحباً بعودتك' subtitle='سجّل دخولك لإدارة مساعدك الذكي على واتساب'><LoginForm /></AuthShell>
}
