import { z } from 'zod'
import { normalizePhone } from '@/lib/utils'

export const phoneSchema = z
  .string()
  .transform((v) => normalizePhone(v))
  .pipe(z.string().regex(/^\+?[0-9]{7,15}$/, 'رقم الهاتف غير صحيح، اكتبه بصيغة دولية مثل +249912345678'))

export const businessSchema = z.object({
  business_name: z.string().trim().min(2, 'اسم النشاط مطلوب').max(120, 'اسم النشاط طويل جداً'),
  business_category: z.string().trim().max(80),
  country: z.string().trim().max(80),
  whatsapp_phone_number: phoneSchema,
})

export const knowledgeSchema = z.string().trim().min(10, 'اكتب معلومات كافية عن نشاطك (10 أحرف على الأقل)').max(20000, 'النص طويل جداً (الحد الأقصى 20,000 حرف)')

export const connectSchema = z.object({
  phone_number_id: z.string().trim().regex(/^[0-9]{5,30}$/),
  waba_id: z.string().trim().regex(/^[0-9]{5,30}$/),
})
