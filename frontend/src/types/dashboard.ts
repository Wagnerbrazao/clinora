import type { NpsSummary } from './engagement'
import type { Appointment } from './scheduling'

export interface Dashboard {
  today: {
    appointments: number
    in_progress: number
    waiting: number
    called: number
    completed: number
    no_show: number
  }
  attendance: { rate: number | null; previous: number | null; delta: number | null }
  /** null para quem não pode ver o financeiro */
  revenue: { forecast_cents: number; received_cents: number } | null
  awaiting_confirmation: number
  by_professional: {
    professional__name: string
    professional__specialty: string
    professional__color: string
    total: number
    done: number
    waiting: number
  }[]
  agenda: Appointment[]
  ai_pending: number
  nps: NpsSummary
}
