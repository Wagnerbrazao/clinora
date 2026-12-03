export type MessageAuthor = 'CONTACT' | 'STAFF' | 'AI' | 'SYSTEM'

export interface Message {
  id: number
  direction: 'INBOUND' | 'OUTBOUND'
  author: MessageAuthor
  author_name: string
  body: string
  created_at: string
}

export interface Conversation {
  id: number
  phone: string
  contact_name: string
  patient: number | null
  patient_name: string | null
  lead: number | null
  status: 'OPEN' | 'PENDING' | 'CLOSED'
  ai_enabled: boolean
  unread: number
  last_message_at: string
  last_message: Message | null
}

export interface ConversationDetail extends Conversation {
  messages: Message[]
}

export interface KnowledgeEntry {
  id: number
  title: string
  content: string
  created_at: string
}
