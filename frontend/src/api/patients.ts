import type { Patient, PatientInput, PatientTimeline } from '@/types'
import { http } from './client'

export const patientsApi = {
  list: (params?: { search?: string; source?: string }) => http.get<Patient[]>('/patients', params),
  get: (id: number) => http.get<Patient>(`/patients/${id}`),
  create: (data: PatientInput) => http.post<Patient>('/patients', data),
  update: (id: number, data: PatientInput) => http.patch<Patient>(`/patients/${id}`, data),
  timeline: (id: number) => http.get<PatientTimeline>(`/patients/${id}/timeline`),
  returns: () => http.get<Patient[]>('/patients/returns'),
}
