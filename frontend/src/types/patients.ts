import type { ClinicalDocument, ClinicalPhoto, MedicalRecord } from './clinical'
import type { PatientPackage, Quote } from './commercial'
import type { FormResponse, Survey } from './engagement'
import type { Charge } from './finance'
import type { Appointment } from './scheduling'

export interface Patient {
  id: number
  name: string
  cpf: string
  birth_date: string | null
  phone: string
  email: string
  gender: string
  source: string
  tags: string[]
  notes: string
  return_due_at: string | null
  referred_by: number | null
  referred_by_name: string | null
  referrals_count: number
  created_at: string
}

export type PatientInput = Partial<Omit<Patient, 'id' | 'created_at' | 'referred_by_name' | 'referrals_count'>>

export interface PatientTimeline {
  appointments: Appointment[]
  records: MedicalRecord[]
  documents: ClinicalDocument[]
  photos: ClinicalPhoto[]
  charges: Charge[]
  quotes: Quote[]
  packages: PatientPackage[]
  forms: FormResponse[]
  surveys: Survey[]
  referrals: { id: number; name: string }[]
}
