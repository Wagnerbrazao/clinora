import type { Campaign, Lead, LeadInput, Patient, PatientPackage, Quote, QuoteInput, Stage } from '@/types'
import { http } from './client'

export const stagesApi = {
  list: () => http.get<Stage[]>('/stages'),
}

export const leadsApi = {
  list: (params?: { stage?: number; source?: string; search?: string }) => http.get<Lead[]>('/leads', params),
  create: (data: LeadInput) => http.post<Lead>('/leads', data),
  update: (id: number, data: LeadInput) => http.patch<Lead>(`/leads/${id}`, data),
  remove: (id: number) => http.del(`/leads/${id}`),
  move: (id: number, stage: number, position?: number) => http.post<Lead>(`/leads/${id}/move`, { stage, position }),
  convert: (id: number) => http.post<Patient>(`/leads/${id}/convert`),
  followUps: () => http.get<Lead[]>('/leads/follow-ups'),
}

export const campaignsApi = {
  list: () => http.get<Campaign[]>('/campaigns'),
  create: (data: Partial<Campaign>) => http.post<Campaign>('/campaigns', data),
  update: (id: number, data: Partial<Campaign>) => http.patch<Campaign>(`/campaigns/${id}`, data),
  remove: (id: number) => http.del(`/campaigns/${id}`),
  audience: (id: number) => http.get<{ count: number; sample: string[] }>(`/campaigns/${id}/audience`),
  send: (id: number) => http.post<Campaign>(`/campaigns/${id}/send`),
}

export const quotesApi = {
  list: (params?: { patient?: number; status?: string }) => http.get<Quote[]>('/quotes', params),
  create: (data: QuoteInput) => http.post<Quote>('/quotes', data),
  update: (id: number, data: Partial<QuoteInput>) => http.patch<Quote>(`/quotes/${id}`, data),
  remove: (id: number) => http.del(`/quotes/${id}`),
  send: (id: number) => http.post<Quote>(`/quotes/${id}/send`),
  approve: (id: number) => http.post<Quote>(`/quotes/${id}/approve`),
  reject: (id: number) => http.post<Quote>(`/quotes/${id}/reject`),
}

export const packagesApi = {
  list: (params?: { patient?: number }) => http.get<PatientPackage[]>('/packages', params),
  create: (data: Partial<PatientPackage>) => http.post<PatientPackage>('/packages', data),
}
