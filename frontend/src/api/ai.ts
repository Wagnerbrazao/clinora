import type { AiAction, AiActionStatus, AiStats, AiStatus, AssistantReply, Automation } from '@/types'
import { monthParam } from '@/lib/format'
import { http } from './client'

export const aiApi = {
  actions: (status?: AiActionStatus) => http.get<AiAction[]>('/ai/actions', { status }),
  approve: (id: number, edits?: Record<string, unknown>) => http.post<AiAction>(`/ai/actions/${id}/approve`, edits ? { edits } : {}),
  reject: (id: number) => http.post<AiAction>(`/ai/actions/${id}/reject`),
  stats: () => http.get<AiStats>('/ai/stats'),
  automations: () => http.get<Automation[]>('/ai/automations'),
  updateAutomation: (id: number, data: Partial<Pick<Automation, 'active' | 'config'>>) =>
    http.patch<Automation>(`/ai/automations/${id}`, data),
  runAutomations: () => http.post<{ created: number }>('/ai/automations/run'),
  assistant: (command: string) => http.post<AssistantReply>('/ai/assistant', { command }),
  explainFinance: (month?: string) => http.post<{ text: string }>('/ai/explain-finance', month ? { month: monthParam(month) } : {}),
  status: () => http.get<AiStatus>('/ai/status'),
}
