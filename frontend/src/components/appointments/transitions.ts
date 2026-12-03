import type { AppointmentStatus } from '@/types'

/** Espelha scheduling/services.py TRANSITIONS. */
export const TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  SCHEDULED: ['CONFIRMED', 'CHECKED_IN', 'CANCELED', 'NO_SHOW'],
  CONFIRMED: ['CHECKED_IN', 'CANCELED', 'NO_SHOW', 'SCHEDULED'],
  CHECKED_IN: ['CALLED', 'IN_PROGRESS', 'CANCELED'],
  CALLED: ['IN_PROGRESS', 'CHECKED_IN'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  NO_SHOW: ['SCHEDULED'],
  CANCELED: ['SCHEDULED'],
}

export const ACTION_LABEL: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Reabrir',
  CONFIRMED: 'Confirmar',
  CHECKED_IN: 'Check-in',
  CALLED: 'Chamar',
  IN_PROGRESS: 'Iniciar atendimento',
  COMPLETED: 'Concluir',
  NO_SHOW: 'Faltou',
  CANCELED: 'Cancelar',
}
