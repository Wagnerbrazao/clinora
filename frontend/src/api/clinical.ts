import type { ClinicalDocument, ClinicalPhoto, DocumentType, MedicalRecord } from '@/types'
import { http } from './client'

export const recordsApi = {
  list: (params?: { patient?: number; professional?: number; appointment?: number }) =>
    http.get<MedicalRecord[]>('/records', params),
  get: (id: number) => http.get<MedicalRecord>(`/records/${id}`),
  create: (data: Partial<MedicalRecord>) => http.post<MedicalRecord>('/records', data),
  update: (id: number, data: Partial<MedicalRecord>) => http.patch<MedicalRecord>(`/records/${id}`, data),
  remove: (id: number, pin: string) => http.del(`/records/${id}`, { pin }),
  sign: (id: number, pin: string) => http.post<MedicalRecord>(`/records/${id}/sign`, { pin }),
  transcribe: (data: { patient: number; professional: number; appointment?: number | null; transcript: string }) =>
    http.post<MedicalRecord>('/records/transcribe', data),
}

export const documentsApi = {
  list: (params?: { patient?: number; type?: DocumentType }) => http.get<ClinicalDocument[]>('/documents', params),
  create: (data: { patient: number; professional: number; type: DocumentType; content: string }) =>
    http.post<ClinicalDocument>('/documents', data),
  draft: (data: { patient: number; professional: number; type: DocumentType; instructions: string }) =>
    http.post<{ content: string }>('/documents/draft', data),
}

export const photosApi = {
  list: (patient: number) => http.get<ClinicalPhoto[]>('/photos', { patient }),
  create: (data: Partial<ClinicalPhoto>) => http.post<ClinicalPhoto>('/photos', data),
  remove: (id: number) => http.del(`/photos/${id}`),
}
