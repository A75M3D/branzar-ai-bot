import { AuthShell } from '@/components/auth-shell'
import { ResetForm } from '@/components/auth-forms'

export default function ResetPasswordPage() {
  return (
    <AuthShell title='كلمة مرور جديدة' subtitle='اختر كلمة مرور قوية لحسابك'>
      <ResetForm />
    </AuthShell>
  )
}
