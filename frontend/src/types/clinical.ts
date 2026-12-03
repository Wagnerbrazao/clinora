export interface MedicalRecord {
  id: number
  patient: number
  patient_name: string
  professional: number
  professional_name: string
  appointment: number | null
  template: string
  subjective: string
  objective: string
  assessment: string
  plan: string
  transcript: string
  ai_generated: boolean
  signed_at: string | null
  created_at: string
  updated_at: string
}

export type DocumentType = 'PRESCRIPTION' | 'CERTIFICATE' | 'EXAM_REQUEST' | 'REFERRAL'

export interface ClinicalDocument {
  id: number
  patient: number
  professional: number
  professional_name: string
  type: DocumentType
  type_label: string
  content: string
  created_at: string
}

export interface ClinicalPhoto {
  id: number
  patient: number
  image_url: string
  label: string
  taken_at: string | null
  notes: string
  created_at: string
}
