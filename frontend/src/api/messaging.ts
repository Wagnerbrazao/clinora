import type { Conversation, ConversationDetail, KnowledgeEntry, Message } from '@/types'
import { http } from './client'

export const conversationsApi = {
  list: (params?: { status?: string; search?: string }) => http.get<Conversation[]>('/conversations', params),
  get: (id: number) => http.get<ConversationDetail>(`/conversations/${id}`),
  update: (id: number, data: Partial<Pick<Conversation, 'ai_enabled' | 'status'>>) =>
    http.patch<Conversation>(`/conversations/${id}`, data),
  send: (id: number, body: string) => http.post<Message>(`/conversations/${id}/send`, { body }),
  simulate: (data: { phone: string; name: string; body: string }) =>
    http.post<{ conversation: number; message: number }>('/conversations/simulate', data),
}

export const knowledgeApi = {
  list: () => http.get<KnowledgeEntry[]>('/knowledge'),
  create: (data: Partial<KnowledgeEntry>) => http.post<KnowledgeEntry>('/knowledge', data),
  update: (id: number, data: Partial<KnowledgeEntry>) => http.patch<KnowledgeEntry>(`/knowledge/${id}`, data),
  remove: (id: number) => http.del(`/knowledge/${id}`),
}
