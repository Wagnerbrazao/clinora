import type {
  Appointment, AppointmentCreate, AppointmentStatus, CallPanel, Professional, ReceptionBoard, Service, WaitlistEntry,
} from '@/types'
import { http } from './client'

export const professionalsApi = {
  list: () => http.get<Professional[]>('/professionals'),
  create: (data: Partial<Professional>) => http.post<Professional>('/professionals', data),
  update: (id: number, data: Partial<Professional>) => http.patch<Professional>(`/professionals/${id}`, data),
  remove: (id: number) => http.del(`/professionals/${id}`),
}

export const servicesApi = {
  list: () => http.get<Service[]>('/services'),
  create: (data: Partial<Service>) => http.post<Service>('/services', data),
  update: (id: number, data: Partial<Service>) => http.patch<Service>(`/services/${id}`, data),
  remove: (id: number) => http.del(`/services/${id}`),
}

export const appointmentsApi = {
  list: (params?: { from?: string; to?: string; professional?: number; patient?: number; status?: string }) =>
    http.get<Appointment[]>('/appointments', params),
  get: (id: number) => http.get<Appointment>(`/appointments/${id}`),
  create: (data: AppointmentCreate) => http.post<Appointment>('/appointments', data),
  reschedule: (id: number, starts_at: string, professional?: number) =>
    http.post<Appointment>(`/appointments/${id}/reschedule`, { starts_at, professional }),
  setStatus: (id: number, status: AppointmentStatus, room?: string) =>
    http.post<Appointment>(`/appointments/${id}/status`, { status, room }),
  slots: (professional: number, date: string, duration_min = 30) =>
    http.get<string[]>('/appointments/slots', { professional, date, duration_min }),
  reception: () => http.get<ReceptionBoard>('/appointments/reception'),
  panel: () => http.get<CallPanel>('/appointments/panel'),
}

export const waitlistApi = {
  list: () => http.get<WaitlistEntry[]>('/waitlist'),
  create: (data: Partial<WaitlistEntry>) => http.post<WaitlistEntry>('/waitlist', data),
  update: (id: number, data: Partial<WaitlistEntry>) => http.patch<WaitlistEntry>(`/waitlist/${id}`, data),
  remove: (id: number) => http.del(`/waitlist/${id}`),
}
