import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
export function toLatinDigits(s: string) {
  return s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
}

/** Keeps digits and a leading plus only. */
export function normalizePhone(s: string) {
  return toLatinDigits(s).replace(/[^0-9+]/g, '')
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('ar-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}
