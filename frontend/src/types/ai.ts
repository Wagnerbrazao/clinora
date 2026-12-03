export type AiActionStatus = 'PROPOSED' | 'APPROVED' | 'EXECUTED' | 'REJECTED' | 'FAILED'

export interface AiAction {
  id: number
  kind: string
  title: string
  summary: string
  reasoning: string
  payload: Record<string, unknown>
  status: AiActionStatus
  status_label: string
  source: string
  model: string
  input_tokens: number
  output_tokens: number
  cost_micro_usd: number
  duration_ms: number
  decided_by_name: string | null
  decided_at: string | null
  executed_at: string | null
  result: unknown
  error: string
  created_at: string
}

export interface AiStats {
  total: number
  pending: number
  executed: number
  rejected: number
  failed: number
  approval_rate: number | null
  cost_usd: number
  tokens: number
}

export interface Automation {
  id: number
  name: string
  trigger: string
  trigger_label?: string
  description: string
  config: Record<string, unknown>
  active: boolean
  last_run_at: string | null
}

export interface AssistantReply {
  reply: string
  actions: AiAction[]
}

export interface AiStatus {
  llm: boolean
  model: string | null
  messaging: string | boolean
  payments: string | boolean
}
