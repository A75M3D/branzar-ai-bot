import type { SupabaseClient } from '@supabase/supabase-js'

type BusinessFields = {
  business_name?: string
  business_category?: string | null
  country?: string | null
  whatsapp_phone_number?: string | null
  business_knowledge?: string
  onboarding_completed?: boolean
}

/** Insert or update the user's business. RLS + column grants enforce ownership. */
export async function saveBusiness(supabase: SupabaseClient, userId: string, existingId: string | null, values: BusinessFields) {
  if (existingId) return supabase.from('businesses').update(values).eq('id', existingId).select('id').single()
  return supabase.from('businesses').insert({ owner_id: userId, ...values }).select('id').single()
}
