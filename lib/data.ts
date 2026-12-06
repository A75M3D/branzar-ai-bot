import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Business } from '@/lib/types'

export const getSession = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return { supabase, user }
})

/** Current user's business (RLS guarantees it is the only one visible). Redirects to login if signed out. */
export const getBusiness = cache(async () => {
  const { supabase, user } = await getSession()
  if (!user) redirect('/login')
  const { data } = await supabase.from('businesses').select('*').eq('owner_id', user.id).maybeSingle()
  return { supabase, user, business: (data as Business | null) ?? null }
})
