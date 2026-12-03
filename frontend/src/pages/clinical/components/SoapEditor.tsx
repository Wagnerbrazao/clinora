import { Lock, PenLine, Save, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { recordsApi } from '@/api'
import { Badge, Button, Card, PinModal, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { dateTime } from '@/lib/format'
import type { MedicalRecord } from '@/types'

const FIELDS = [
  { key: 'subjective', label: 'S · Subjetivo', hint: 'Queixa principal, história, sintomas relatados' },
  { key: 'objective', label: 'O · Objetivo', hint: 'Exame físico, sinais vitais, achados' },
  { key: 'assessment', label: 'A · Avaliação', hint: 'Hipóteses diagnósticas' },
  { key: 'plan', label: 'P · Plano', hint: 'Conduta, prescrições, orientações, retorno' },
] as const

type SoapKey = (typeof FIELDS)[number]['key']

interface Props {
  record: MedicalRecord | null
  patientId: number
  professionalId: number | null
  appointmentId: number | null
  onSaved: (r: MedicalRecord | null) => void
}

/** Editor SOAP: cria/edita evolução, assina com PIN (imutável) e exclui rascunhos. */
export function SoapEditor({ record, patientId, professionalId, appointmentId, onSaved }: Props) {
  const { can } = useAuth()
  const [values, setValues] = useState<Record<SoapKey, string>>({
    subjective: record?.subjective ?? '',
    objective: record?.objective ?? '',
    assessment: record?.assessment ?? '',
    plan: record?.plan ?? '',
  })
  const [pinFor, setPinFor] = useState<'sign' | 'delete' | null>(null)
  const signed = Boolean(record?.signed_at)
  const editable = can('records:write') && !signed
  const inv = [['records'], ['patients', patientId]]

  const save = useAction(
    () =>
      record
        ? recordsApi.update(record.id, values)
        : recordsApi.create({ ...values, patient: patientId, professional: professionalId!, appointment: appointmentId, template: 'SOAP' }),
    { success: 'Evolução salva', invalidate: inv, onSuccess: onSaved },
  )
  const sign = useAction(
    async (pin: string) => {
      if (editable) await recordsApi.update(record!.id, values)
      return recordsApi.sign(record!.id, pin)
    },
    { success: 'Prontuário assinado', invalidate: inv, onSuccess: (r) => { setPinFor(null); onSaved(r) } },
  )
  const remove = useAction((pin: string) => recordsApi.remove(record!.id, pin), {
    success: 'Evolução excluída',
    invalidate: inv,
    onSuccess: () => { setPinFor(null); onSaved(null) },
  })

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h3 className="flex-1 text-sm font-semibold">{record ? `Evolução de ${dateTime(record.created_at)}` : 'Nova evolução'}</h3>
        {record?.ai_generated && (
          <Badge tone="violet">
            <Sparkles className="size-3" /> Rascunho da IA
          </Badge>
        )}
        {signed ? (
          <Badge tone="green">
            <Lock className="size-3" /> Assinado {dateTime(record!.signed_at)}
          </Badge>
        ) : (
          record && <Badge tone="amber">Não assinado</Badge>
        )}
      </div>
      {record?.ai_generated && !signed && (
        <p className="mb-4 rounded-xl bg-violet-50 p-3 text-xs text-violet-700">
          Este rascunho foi estruturado pela IA a partir da transcrição. Revise cada campo antes de assinar — nada é assinado sem a sua revisão.
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {FIELDS.map((f) => (
          <Textarea
            key={f.key}
            label={f.label}
            placeholder={f.hint}
            rows={5}
            disabled={!editable}
            value={values[f.key]}
            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
          />
        ))}
      </div>
      {record?.transcript && (
        <details className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
          <summary className="cursor-pointer font-medium">Transcrição original</summary>
          <p className="mt-2 whitespace-pre-line">{record.transcript}</p>
        </details>
      )}
      {editable && (
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          {record && can('records:delete') && (
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setPinFor('delete')}>
              Excluir
            </Button>
          )}
          <Button variant="secondary" icon={<Save className="size-4" />} loading={save.isPending} disabled={!record && !professionalId} onClick={() => save.mutate()}>
            Salvar rascunho
          </Button>
          {record && (
            <Button icon={<PenLine className="size-4" />} onClick={() => setPinFor('sign')}>
              Assinar
            </Button>
          )}
        </div>
      )}
      <PinModal
        open={pinFor !== null}
        title={pinFor === 'sign' ? 'Assinar prontuário' : 'Excluir evolução'}
        description={pinFor === 'sign' ? 'Depois de assinado, o prontuário não pode mais ser alterado.' : 'A exclusão fica registrada na auditoria.'}
        loading={sign.isPending || remove.isPending}
        onClose={() => setPinFor(null)}
        onConfirm={(pin) => (pinFor === 'sign' ? sign.mutate(pin) : remove.mutate(pin))}
      />
    </Card>
  )
}
