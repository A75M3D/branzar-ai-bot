import { AuthShell } from '@/components/auth-shell'
import { ForgotForm } from '@/components/auth-forms'

export default function ForgotPasswordPage() {
  return (
    <AuthShell title='نسيت كلمة المرور؟' subtitle='أدخل بريدك الإلكتروني وسنرسل لك رابط الاستعادة'>
      <ForgotForm />
    </AuthShell>
  )
}
