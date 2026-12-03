export interface Professional {
  id: number
  name: string
  specialty: string
  council: string
  color: string
  payout_percent: number
  active: boolean
  user: number | null
}

export interface Service {
  id: number
  name: string
  duration_min: number
  price_cents: number
  return_in_days: number | null
  active: boolean
}

export type AppointmentStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'CALLED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'NO_SHOW'
  | 'CANCELED'

export type AppointmentType = 'IN_PERSON' | 'TELEMEDICINE'

export interface Appointment {
  id: number
  patient: number
  patient_name: string
  patient_phone: string
  professional: number
  professional_name: string
  professional_color: string
  service: number | null
  service_name: string | null
  package: number | null
  starts_at: string
  ends_at: string
  status: AppointmentStatus
  status_label: string
  type: AppointmentType
  price_cents: number
  room: string
  notes: string
  telemed_url: string
  booked_online: boolean
  confirmed_at: string | null
  checked_in_at: string | null
  called_at: string | null
  started_at: string | null
  finished_at: string | null
  created_at: string
}

export interface AppointmentCreate {
  patient: number
  professional: number
  service?: number | null
  package?: number | null
  starts_at: string
  duration_min?: number
  type?: AppointmentType
  price_cents?: number
  notes?: string
  room?: string
}

export type ReceptionBoard = Record<'upcoming' | 'waiting' | 'called' | 'in_progress' | 'done' | 'missed', Appointment[]>

export interface PanelCall {
  id: number
  patient: string
  professional: string
  room: string
  called_at: string
}

export interface CallPanel {
  current: PanelCall | null
  history: PanelCall[]
}

export interface WaitlistEntry {
  id: number
  patient: number
  patient_name: string
  patient_phone: string
  professional: number | null
  professional_name: string | null
  service: number | null
  service_name: string | null
  preferred_period: string
  notes: string
  status: 'OPEN' | 'SCHEDULED' | 'CANCELED'
  created_at: string
}
