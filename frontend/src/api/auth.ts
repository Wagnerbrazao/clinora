import type { AuditLog, AuthResponse, Clinic, Me, Member, PermissionCatalog } from '@/types'
import { http } from './client'

export const authApi = {
  login: (email: string, password: string) => http.public.post<AuthResponse>('/auth/login', { email, password }),
  signup: (data: { clinic_name: string; name: string; email: string; password: string; phone?: string }) =>
    http.public.post<AuthResponse>('/auth/signup', data),
  me: () => http.get<Me>('/auth/me'),
  setPin: (pin: string) => http.post<{ ok: boolean }>('/auth/pin', { pin }),
  permissions: () => http.get<PermissionCatalog>('/permissions'),
}

export const clinicApi = {
  get: () => http.get<Clinic>('/clinic'),
  update: (data: Partial<Clinic>) => http.patch<Clinic>('/clinic', data),
}

export const teamApi = {
  list: () => http.get<Member[]>('/team'),
  create: (data: Partial<Member> & { password?: string }) => http.post<Member>('/team', data),
  update: (id: number, data: Partial<Member> & { password?: string }) => http.patch<Member>(`/team/${id}`, data),
}

export const auditApi = {
  list: (params?: { actor?: string; entity?: string; entity_id?: string }) => http.get<AuditLog[]>('/audit', params),
}
