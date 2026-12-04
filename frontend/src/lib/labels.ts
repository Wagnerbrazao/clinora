import type { AppointmentStatus, ChargeStatus, PaymentMethod, Role } from '@/types'

export type Tone = 'gray' | 'blue' | 'green' | 'amber' | 'red' | 'violet' | 'sky'

export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; tone: Tone; color: string }> = {
  SCHEDULED: { label: 'Agendada', tone: 'gray', color: '#94a3b8' },
  CONFIRMED: { label: 'Confirmada', tone: 'blue', color: '#2f6fed' },
  CHECKED_IN: { label: 'Na sala de espera', tone: 'amber', color: '#f59e0b' },
  CALLED: { label: 'Chamada', tone: 'violet', color: '#8b5cf6' },
  IN_PROGRESS: { label: 'Em atendimento', tone: 'sky', color: '#0ea5e9' },
  COMPLETED: { label: 'Concluída', tone: 'green', color: '#10b981' },
  NO_SHOW: { label: 'Faltou', tone: 'red', color: '#ef4444' },
  CANCELED: { label: 'Cancelada', tone: 'gray', color: '#cbd5e1' },
}

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  PIX: 'Pix',
  BOLETO: 'Boleto',
  CARD: 'Cartão',
  CASH: 'Dinheiro',
  LINK: 'Link de pagamento',
  TRANSFER: 'Transferência',
}

export const CHARGE_STATUS: Record<ChargeStatus, Tone> = {
  PENDING: 'amber',
  PAID: 'green',
  OVERDUE: 'red',
  CANCELED: 'gray',
}

export const ROLES: Record<Role, string> = {
  ADMIN: 'Administrador',
  RECEPTION: 'Recepção',
  PROFESSIONAL: 'Profissional de saúde',
  FINANCE: 'Financeiro',
}

export const AI_ACTION_KINDS: Record<string, string> = {
  REPLY_WHATSAPP: 'Responder no WhatsApp',
  SEND_MESSAGE: 'Enviar mensagem',
  SCHEDULE_APPOINTMENT: 'Agendar consulta',
  CONFIRM_APPOINTMENT: 'Confirmar consulta',
  CANCEL_APPOINTMENT: 'Cancelar consulta',
  RESCHEDULE_APPOINTMENT: 'Remarcar consulta',
  CREATE_CHARGE: 'Criar cobrança',
  FILL_WAITLIST_SLOT: 'Encaixar da lista de espera',
  DAILY_SUMMARY: 'Resumo do dia',
}

export const AI_SOURCES: Record<string, string> = {
  WHATSAPP: 'WhatsApp',
  AUTOMATION: 'Automação',
  ASSISTANT: 'Assistente',
  SYSTEM: 'Sistema',
}

export const PERMISSION_LABELS: Record<string, string> = {
  'dashboard:read': 'Ver painel',
  'patients:read': 'Ver pacientes',
  'patients:write': 'Editar pacientes',
  'agenda:read': 'Ver agenda',
  'agenda:write': 'Editar agenda',
  'reception:operate': 'Operar recepção',
  'records:read': 'Ver prontuários',
  'records:write': 'Escrever prontuários',
  'records:delete': 'Excluir prontuários',
  'documents:write': 'Emitir documentos',
  'quotes:read': 'Ver orçamentos',
  'quotes:write': 'Editar orçamentos',
  'inventory:read': 'Ver estoque',
  'inventory:write': 'Movimentar estoque',
  'finance:read': 'Ver financeiro',
  'finance:write': 'Editar financeiro',
  'cash:operate': 'Operar caixa',
  'charges:read': 'Ver cobranças',
  'charges:write': 'Criar cobranças',
  'payouts:manage': 'Gerir repasses',
  'invoices:write': 'Emitir notas fiscais',
  'commercial:read': 'Ver comercial',
  'commercial:write': 'Editar comercial',
  'campaigns:send': 'Enviar campanhas',
  'whatsapp:read': 'Ver WhatsApp',
  'whatsapp:write': 'Responder WhatsApp',
  'ai:approve': 'Aprovar ações da IA',
  'ai:configure': 'Configurar IA',
  'forms:manage': 'Gerir formulários',
  'audit:read': 'Ver auditoria',
  'users:manage': 'Gerir equipe',
  'settings:manage': 'Configurações da clínica',
}
