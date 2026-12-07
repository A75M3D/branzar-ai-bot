'use client'

import { useState } from 'react'
import { FileText, Loader2, Upload, X } from 'lucide-react'
import { Textarea } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'

const MAX_CHARS = 20000
const MAX_FILE_BYTES = 8 * 1024 * 1024

export function KnowledgeEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function importPdf(file?: File) {
    setError('')
    setStatus('')
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return setError('اختر ملف PDF فقط.')
    if (file.size > MAX_FILE_BYTES) return setError('حجم الملف أكبر من 8 ميغابايت.')
    setBusy(true)
    try {
      const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString()
      const bytes = new Uint8Array(await file.arrayBuffer())
      const pdf = await pdfjs.getDocument({ data: bytes, isEvalSupported: false }).promise
      const chunks: string[] = []
      for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
        const page = await pdf.getPage(pageNo)
        const content = await page.getTextContent()
        const line = content.items.map((item) => 'str' in item ? item.str : '').filter(Boolean).join(' ')
        if (line.trim()) chunks.push(line.trim())
        if (chunks.join('\n').length > MAX_CHARS) break
      }
      const text = chunks.join('\n')
      if (!text.trim()) throw new Error('لم نعثر على نص قابل للاستخراج. إذا كان الملف ممسوحاً ضوئياً، حوّله إلى نص أو استخدم ملف PDF يدعم البحث.')
      if (text.length > MAX_CHARS) throw new Error('النص المستخرج يتجاوز الحد المسموح (20,000 حرف). اختصر الملف ثم أعد المحاولة.')
      const merged = value.trim() ? `${value.trim()}\n\n${text}` : text
      if (merged.length > MAX_CHARS) throw new Error('إضافة هذا الملف ستتجاوز الحد الأقصى. قلّل النص الحالي أو استبدله بالمحتوى المستخرج.')
      onChange(merged)
      setStatus(`تم استخراج ${text.length.toLocaleString('ar')} حرفاً من ${pdf.numPages} صفحة. راجع النص قبل الحفظ.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر قراءة الملف. جرّب ملف PDF آخر.')
    } finally {
      setBusy(false)
    }
  }

  return <div className='space-y-3'>
    {error && <Notice type='error'>{error}</Notice>}
    {status && <Notice type='success'>{status}</Notice>}
    <Textarea value={value} onChange={(e) => onChange(e.target.value.slice(0, MAX_CHARS))} maxLength={MAX_CHARS} rows={12} dir='auto' placeholder='اكتب نبذة النشاط، الخدمات والأسعار، أوقات العمل، الموقع، الأسئلة المتكررة، وأي تعليمات مهمة…' className='min-h-[250px] resize-y' />
    <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
      <div className='flex items-center gap-2 text-xs text-muted'><FileText className='h-4 w-4' /><span>{value.length.toLocaleString('ar')} / {MAX_CHARS.toLocaleString('ar')} حرف</span><span>·</span><span>يُخزّن النص المستخرج فقط، ولا نحتفظ بملف PDF</span></div>
      <label className='inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-brand-light has-[:disabled]:cursor-wait has-[:disabled]:opacity-60'>
        {busy ? <Loader2 className='h-4 w-4 animate-spin' /> : <Upload className='h-4 w-4' />}{busy ? 'جارٍ استخراج النص…' : 'استيراد نص من PDF'}
        <input type='file' accept='application/pdf,.pdf' disabled={busy} className='sr-only' onChange={(e) => { void importPdf(e.target.files?.[0]); e.currentTarget.value = '' }} />
      </label>
    </div>
  </div>
}
