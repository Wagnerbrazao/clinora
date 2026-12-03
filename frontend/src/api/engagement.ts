import type {
  FormResponse, FormTemplate, NpsSummary, PublicClinic, PublicForm, PublicSurvey, Survey,
} from '@/types'
import { http } from './client'

export const formsApi = {
  list: () => http.get<FormTemplate[]>('/forms'),
  create: (data: Partial<FormTemplate>) => http.post<FormTemplate>('/forms', data),
  update: (id: number, data: Partial<FormTemplate>) => http.patch<FormTemplate>(`/forms/${id}`, data),
  remove: (id: number) => http.del(`/forms/${id}`),
  send: (id: number, patient: number, appointment?: number | null) =>
    http.post<FormResponse>(`/forms/${id}/send`, { patient, appointment }),
  responses: (params?: { patient?: number }) => http.get<FormResponse[]>('/form-responses', params),
}

export const surveysApi = {
  list: () => http.get<Survey[]>('/surveys'),
  nps: () => http.get<NpsSummary>('/surveys/nps'),
}

export const publicApi = {
  clinic: (slug: string) => http.public.get<PublicClinic>(`/public/clinics/${slug}`),
  slots: (slug: string, professional: number, date: string, service?: number) =>
    http.public.get<string[]>(`/public/clinics/${slug}/slots`, { professional, date, service }),
  book: (slug: string, data: { name: string; phone: string; email?: string; professional: number; service?: number | null; starts_at: string }) =>
    http.public.post<{ id: number; starts_at: string; professional: string }>(`/public/clinics/${slug}/book`, data),
  form: (token: string) => http.public.get<PublicForm>(`/public/forms/${token}`),
  submitForm: (token: string, answers: Record<string, unknown>, signed_name: string) =>
    http.public.post<PublicForm>(`/public/forms/${token}`, { answers, signed_name }),
  survey: (token: string) => http.public.get<PublicSurvey>(`/public/surveys/${token}`),
  answerSurvey: (token: string, score: number, comment: string) =>
    http.public.post<PublicSurvey>(`/public/surveys/${token}`, { score, comment }),
}
