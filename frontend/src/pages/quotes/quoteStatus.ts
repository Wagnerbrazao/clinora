import type { Tone } from '@/lib/labels'
import type { Quote } from '@/types'

export const QUOTE_STATUS: Record<Quote['status'], { label: string; tone: Tone }> = {
  DRAFT: { label: 'Rascunho', tone: 'gray' },
  SENT: { label: 'Enviado', tone: 'blue' },
  APPROVED: { label: 'Aprovado', tone: 'green' },
  REJECTED: { label: 'Recusado', tone: 'red' },
}
