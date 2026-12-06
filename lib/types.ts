export type Business = {
  id: string
  owner_id: string
  business_name: string
  business_category: string | null
  country: string | null
  whatsapp_phone_number: string | null
  whatsapp_phone_number_id: string | null
  whatsapp_business_account_id: string | null
  whatsapp_verified_at: string | null
  business_knowledge: string
  assistant_active: boolean
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}

export type AssistantSettings = {
  id: string
  business_id: string
  response_language: 'ar' | 'en' | 'auto'
  response_tone: 'friendly' | 'professional' | 'brief'
  max_replies_per_minute: number
}

export type Conversation = {
  id: string
  business_id: string
  customer_phone: string
  last_message: string | null
  last_message_at: string
  created_at: string
}

export type Message = {
  id: string
  conversation_id: string
  direction: 'incoming' | 'outgoing'
  message_text: string
  created_at: string
}

export function isConnected(b: Pick<Business, 'whatsapp_phone_number_id' | 'whatsapp_verified_at'>) {
  return !!b.whatsapp_phone_number_id && !!b.whatsapp_verified_at
}
