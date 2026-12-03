export interface Stage {
  id: number
  name: string
  order: number
  color: string
  kind: 'OPEN' | 'WON' | 'LOST'
  leads_count: number
  total_cents: number | null
}

export interface Lead {
  id: number
  stage: number
  stage_name: string
  patient: number | null
  name: string
  phone: string
  email: string
  source: string
  interest: string
  value_cents: number
  notes: string
  next_follow_up_at: string | null
  lost_reason: string
  position: number
  created_at: string
  updated_at: string
}

export type LeadInput = Partial<Omit<Lead, 'id' | 'stage_name' | 'patient' | 'created_at' | 'updated_at'>>

export interface CampaignAudience {
  tags?: string[]
  source?: string
  inactive_days?: number
}

export interface Campaign {
  id: number
  name: string
  message: string
  audience: CampaignAudience
  status: 'DRAFT' | 'SENT'
  sent_at: string | null
  sent_count: number
  created_at: string
}

export interface QuoteItem {
  id?: number
  service: number | null
  description: string
  quantity: number
  unit_cents: number
}

export interface Quote {
  id: number
  patient: number
  patient_name: string
  status: 'DRAFT' | 'SENT' | 'APPROVED' | 'REJECTED'
  items: QuoteItem[]
  discount_cents: number
  subtotal_cents: number
  total_cents: number
  valid_until: string | null
  notes: string
  created_at: string
}

export interface QuoteInput {
  patient: number
  items: QuoteItem[]
  discount_cents?: number
  valid_until?: string | null
  notes?: string
}

export interface PatientPackage {
  id: number
  patient: number
  patient_name: string
  service: number | null
  name: string
  total_sessions: number
  used_sessions: number
  remaining: number
  price_cents: number
  expires_at: string | null
  created_at: string
}
