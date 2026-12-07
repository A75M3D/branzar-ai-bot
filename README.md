# BranZar AI Bot

مساعد خدمة عملاء عربي على WhatsApp Business Cloud API الرسمي. واجهة Next.js 15 تُصدّر كملفات ثابتة لـ GitHub Pages؛ المصادقة والبيانات والردود الفعلية تتطلب Supabase وMeta وAnthropic مُعدة بشكل منفصل.

## تشغيل محلي

- Node.js 20.6 أو أحدث.
- `npm ci`
- انسخ `.env.example` إلى `.env.local` وأدخل عنوان Supabase ومفتاح النشر العام فقط.
- `npm run dev` ثم افتح `http://localhost:3000`.
- `npm run typecheck`, `npm run build`, و`npm audit` للفحص.

### اختبار سريع حقيقي

بعد ضبط الإعدادات، شغّل:

```bash
npm ci
npm run test:smoke
```

هذا الاختبار لا يرسل رسالة واتساب. يفحص أن الموقع المنشور والـWebhook متاحان، وأن مصافحة Meta ترفض الرموز الخاطئة، وأن التوقيع ووظيفة `retry-events` محميان. نجاحه يعني أن طبقة الوصول والحماية الأساسية تعمل؛ أما الرد الحي فيحتاج اختبارًا برسالة فعلية من رقم واتساب.

للتأكد من مصافحة Meta أيضًا، ضع رمز التحقق محليًا فقط ثم شغّل الاختبار:

```bash
SMOKE_VERIFY_TOKEN='نفس WHATSAPP_VERIFY_TOKEN في Supabase' npm run test:smoke
```

يوجد اختبار حي اختياري لـpayload موقّع يحاكي رسالة واردة. لا تشغّله إلا إذا كان رقم `SMOKE_TO` رقم اختبار تملكه، لأن النظام قد يرسل ردًا حقيقيًا:

```bash
SMOKE_MODE=live \
SMOKE_ALLOW_LIVE=1 \
SMOKE_META_APP_SECRET='...' \
SMOKE_PHONE_NUMBER_ID='...' \
SMOKE_WABA_ID='...' \
SMOKE_TO='رقم_الاختبار_بدون_+' \
SMOKE_VERIFY_TOKEN='...' \
npm run test:smoke
```

لا تضف هذه القيم إلى Git أو GitHub Actions logs. بعد نجاح الاختبار الحي، أرسل رسالة فعلية من هاتف الاختبار إلى رقم واتساب التجاري وتحقق من وصول الرد ومن ظهور المحادثة في لوحة التحكم.

## GitHub Pages

المستودع مهيأ للنشر عبر GitHub Actions إلى `https://a75m3d.github.io/branzar-ai-bot/` عند دفع التغييرات إلى `main`. يبني workflow نسخة static export إلى `out/` وينشرها. لا يوجد خادم Next.js أو API routes على Pages؛ جميع العمليات الحساسة تتم عبر سياسات Supabase وEdge Functions.

عنوان Supabase ومفتاح `sb_publishable_...` موجودان في workflow لأنهما قيمتان عامتان مخصصتان للعميل؛ الوصول إلى البيانات محمي بمصادقة Supabase وRLS. لا تضع مفتاح `service_role` أو مفاتيح Meta أو Anthropic في الواجهة أو المستودع. أضف عنوان callback المسموح في إعدادات Supabase Auth: `https://a75m3d.github.io/branzar-ai-bot/auth/callback/` وكذلك نطاق الموقع في قائمة Redirect URLs.

## قاعدة Supabase

المشروع المستقل `BranZar AI Bot` في منطقة `eu-north-1` مهيأ، وقد طُبقت مهاجرات `supabase/migrations/` بالترتيب. الجداول وسياسات RLS تعزل بيانات النشاط، بينما تمنع صلاحيات الأعمدة العميل من كتابة phone number IDs أو علامة توثيق Meta. لا تستخدم مشروع قاعدة بيانات آخر يحمل اسم نشاط مختلف.

## وظائف WhatsApp

نُشرت وظيفتا `whatsapp-webhook` و`retry-events` على Supabase. عنوان الـWebhook هو `https://zqddhzkhpgsbrrrepmcb.supabase.co/functions/v1/whatsapp-webhook`. **الرد الحي غير مفعّل بعد** إلى أن تُضبط الأسرار التالية من Supabase Dashboard ← Edge Functions ← Secrets؛ لا تضعها في المتصفح أو المستودع ولا ترسلها في المحادثة:

- `WHATSAPP_VERIFY_TOKEN`
- `META_APP_SECRET`
- `WHATSAPP_TOKEN`
- `ANTHROPIC_API_KEY`
- اختياري: `ANTHROPIC_MODEL`, `GRAPH_API_VERSION`

بيئة Supabase توفر `SUPABASE_URL` و`SUPABASE_SERVICE_ROLE_KEY` تلقائياً لبيئة Edge. في Meta، وجّه Webhook إلى العنوان أعلاه واشترك في حقل `messages`. تحقق GET يتطلب `WHATSAPP_VERIFY_TOKEN`، وPOST يرفض التواقيع غير الصحيحة عبر `X-Hub-Signature-256`. استدعِ `retry-events` كل دقيقة من خدمة جدولة موثوقة مع Bearer service-role token؛ لا تضع هذا الرمز في المتصفح أو مستودع GitHub. أضف callback المسموح `https://a75m3d.github.io/branzar-ai-bot/auth/callback/` في Supabase Auth.

### حدود الربط الحالية

الاستقبال والإجابة عبر Edge Function رسمي، لكن OAuth/Embedded Signup مع Meta لم يُربط بعد. لا يمكن تفعيل مساعد الحساب حتى تُسجّل معرّفات الرقم وWABA ووقت التحقق من جهة خادمية موثوقة. لا تُدخل هذه الحقول من المتصفح ولا تمنحها صلاحيات كتابة للمالك.

تُسجّل حالات الإرسال الملتبسة `delivery_unknown` ولا يعاد الإرسال تلقائياً لتجنّب الردود المكررة؛ تتطلب مراجعة يدوية. هذا يفضّل عدم الإرسال التلقائي على تكرار رسالة مرّ احتمال قبولها لدى Meta.

## ملفات المعرفة

يمكن لصاحب الحساب لصق نص أو استيراد PDF حتى 8 MB. يُستخرج نص PDF محلياً داخل المتصفح، ويُعرض للمراجعة ثم يُحفظ النص فقط داخل `businesses.business_knowledge` (حد أقصى 20,000 حرف)؛ لا يُرفع الملف إلى التخزين.
