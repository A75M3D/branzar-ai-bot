import { AuthShell } from '@/components/auth-shell'
import { RegisterForm } from '@/components/auth-forms'

export default function RegisterPage() {
  return (
    <AuthShell title='أنشئ حسابك' subtitle='ابدأ بإعداد مساعدك الذكي في دقائق'>
      <RegisterForm />
    </AuthShell>
  )
}
