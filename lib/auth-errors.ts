export function arabicAuthError(message: string) {
  const s = message.toLowerCase()
  if (s.includes('invalid login')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
  if (s.includes('already registered')) return 'هذا البريد مسجّل مسبقاً، جرّب تسجيل الدخول'
  if (s.includes('email not confirmed')) return 'يرجى تأكيد بريدك الإلكتروني أولاً من الرسالة التي وصلتك'
  if (s.includes('password')) return 'كلمة المرور ضعيفة، استخدم 8 أحرف على الأقل'
  if (s.includes('rate limit') || s.includes('too many')) return 'محاولات كثيرة، انتظر قليلاً ثم أعد المحاولة'
  return 'حدث خطأ غير متوقع، حاول مجدداً'
}
