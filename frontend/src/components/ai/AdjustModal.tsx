import { useState } from 'react'
import { Button, Input, Modal, Textarea } from '@/components/ui'
import type { AiAction } from '@/types'

const LABELS: Record<string, string> = {
  body: 'Mensagem',
  message: 'Mensagem',
  text: 'Texto',
  starts_at: 'Início',
  amount_cents: 'Valor (centavos)',
  description: 'Descrição',
  due_date: 'Vencimento',
  room: 'Sala',
  notes: 'Observações',
}

/** Campos editáveis = valores simples do payload (exceto ids). */
function editableKeys(payload: Record<string, unknown>): string[] {
  return Object.entries(payload)
    .filter(([k, v]) => (typeof v === 'string' || typeof v === 'number') && !k.endsWith('_id') && k !== 'id' && !['patient', 'professional', 'appointment', 'conversation', 'service', 'phone', 'name'].includes(k))
    .map(([k]) => k)
}

function toLocalInput(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

interface Props {
  action: AiAction
  loading?: boolean
  onClose: () => void
  onApprove: (edits: Record<string, unknown>) => void
}

export function AdjustModal({ action, loading, onClose, onApprove }: Props) {
  const keys = editableKeys(action.payload)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(keys.map((k) => [k, k.endsWith('_at') ? toLocalInput(String(action.payload[k])) : String(action.payload[k] ?? '')])),
  )

  const submit = () => {
    const edits: Record<string, unknown> = {}
    for (const k of keys) {
      const original = action.payload[k]
      let v: unknown = values[k]
      if (k.endsWith('_at')) v = new Date(values[k]).toISOString()
      else if (typeof original === 'number') v = Number(values[k])
      const before = k.endsWith('_at') ? new Date(String(original)).toISOString() : original
      if (v !== before) edits[k] = v
    }
    onApprove(edits)
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Ajustar antes de aprovar"
      subtitle={action.title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={submit} loading={loading}>
            Aprovar com ajustes
          </Button>
        </>
      }
    >
      {keys.length === 0 ? (
        <p className="text-sm text-slate-500">Esta ação não tem campos ajustáveis.</p>
      ) : (
        <div className="space-y-3">
          {keys.map((k) => {
            const label = LABELS[k] ?? k
            const set = (v: string) => setValues((s) => ({ ...s, [k]: v }))
            if (k.endsWith('_at')) return <Input key={k} label={label} type="datetime-local" value={values[k]} onChange={(e) => set(e.target.value)} />
            if (values[k].length > 60 || ['body', 'message', 'text'].includes(k))
              return <Textarea key={k} label={label} rows={5} value={values[k]} onChange={(e) => set(e.target.value)} />
            return <Input key={k} label={label} value={values[k]} onChange={(e) => set(e.target.value)} />
          })}
        </div>
      )}
    </Modal>
  )
}
