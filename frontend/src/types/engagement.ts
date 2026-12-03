export type FormFieldType = 'text' | 'textarea' | 'yesno' | 'select' | 'consent'

export interface FormField {
  id: string
  label: string
  type: FormFieldType
  options?: string[]
  required?: boolean
}

export interface FormTemplate {
  id: number
  name: string
  fields: FormField[]
  active: boolean
  created_at: string
}

export interface FormResponse {
  id: number
  template: number
  template_name: string
  patient: number
  patient_name: string
  appointment: number | null
  token: string
  answers: Record<string, unknown> | null
  submitted_at: string | null
  signed_name: string
  created_at: string
  url?: string
}

export interface Survey {
  id: number
  patient: number
  patient_name: string
  appointment: number
  professional_name: string | null
  score: number | null
  comment: string
  answered_at: string | null
  created_at: string
}

export interface NpsStats {
  responses: number
  nps: number | null
  average: number
}

export interface NpsSummary extends NpsStats {
  by_professional: (NpsStats & { professional: string | null })[]
  sent: number
}

export interface PublicClinic {
  name: string
  address: string
  phone: string
  services: { id: number; name: string; duration_min: number; price_cents: number }[]
  professionals: { id: number; name: string; specialty: string }[]
  /** 0 = segunda … 6 = domingo */
  working_days: number[]
}

export interface PublicForm {
  clinic: string
  patient: string
  name: string
  fields: FormField[]
  submitted: boolean
}

export interface PublicSurvey {
  clinic: string
  patient: string
  answered: boolean
}
