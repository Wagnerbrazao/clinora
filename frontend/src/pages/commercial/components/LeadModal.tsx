import { Trash2, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { leadsApi } from '@/api'
import { Button, Input, Modal, MoneyInput, Select, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import type { Lead, LeadInput, Stage } from '@/types'

const SOURCES = ['Instagram', 'WhatsApp', 'Google', 'Indicação', 'Site', 'Facebook', 'Outro']

function toLocal(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

interface Props {
  lead: Lead | null
  stageId: number
  stages: Stage[]
  onClose: () => void
}

/** Criação (lead=null) e edição de lead. */
export function LeadModal({ lead, stageId, stages, onClose }: Props) {
  const navigate = useNavigate()
  const { can } = useAuth()
  const [form, setForm] = useState<LeadInput>(() => ({
    stage: lead?.stage ?? stageId,
    name: lead?.name ?? '',
    phone: lead?.phone ?? '',
    email: lead?.email ?? '',
    source: lead?.source ?? '',
    interest: lead?.interest ?? '',
    value_cents: lead?.value_cents ?? 0,
    notes: lead?.notes ?? '',
    lost_reason: lead?.lost_reason ?? '',
  }))
  const [followUp, setFollowUp] = useState(toLocal(lead?.next_follow_up_at ?? null))
  const set = <K extends keyof LeadInput>(k: K, v: LeadInput[K]) => setForm((f) => ({ ...f, [k]: v }))
  const inv = [['leads'], ['stages']]
  const payload = (): LeadInput => ({ ...form, next_follow_up_at: followUp ? new Date(followUp).toISOString() : null })
  const save = useAction(() => (lead ? leadsApi.update(lead.id, payload()) : leadsApi.create(payload())), {
    success: lead ? 'Lead atualizado' : 'Lead criado',
    invalidate: inv,
    onSuccess: onClose,
  })
  const remove = useAction(() => leadsApi.remove(lead!.id), { success: 'Lead excluído', invalidate: inv, onSuccess: onClose })
  const convert = useAction(() => leadsApi.convert(lead!.id), {
    success: 'Lead convertido em paciente',
    invalidate: [...inv, ['patients']],
    onSuccess: (p) => navigate(`/pacientes/${p.id}`),
  })
  const stage = stages.find((s) => s.id === form.stage)
  const writable = can('commercial:write')

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={lead ? lead.name : 'Novo lead'}
      subtitle={lead ? `Etapa: ${lead.stage_name}` : undefined}
      footer={
        <div className="flex w-full flex-wrap items-center gap-2">
          {lead && writable && (
            <Button variant="ghost" className="text-red-500" icon={<Trash2 className="size-4" />} loading={remove.isPending} onClick={() => confirm('Excluir este lead?') && remove.mutate()}>
              Excluir
            </Button>
          )}
          {lead && !lead.patient && can('commercial:write', 'patients:write') && (
            <Button variant="soft" icon={<UserCheck className="size-4" />} loading={convert.isPending} onClick={() => convert.mutate()}>
              Converter em paciente
            </Button>
          )}
          {lead?.patient && (
            <Button variant="soft" onClick={() => navigate(`/pacientes/${lead.patient}`)}>Ver paciente</Button>
          )}
          <span className="flex-1" />
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          {writable && <Button loading={save.isPending} disabled={!form.name?.trim()} onClick={() => save.mutate()}>Salvar</Button>}
        </div>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Nome" value={form.name} onChange={(e) => set('name', e.target.value)} wrapperClassName="sm:col-span-2" autoFocus={!lead} />
        <Input label="WhatsApp" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="(11) 99999-0000" />
        <Input label="E-mail" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        <Select label="Origem" placeholder="Selecione" value={form.source} onChange={(e) => set('source', e.target.value)} options={[...new Set([...SOURCES, ...(form.source ? [form.source] : [])])].map((s) => ({ value: s, label: s }))} />
        <Input label="Interesse" value={form.interest} onChange={(e) => set('interest', e.target.value)} placeholder="Ex.: Toxina botulínica" />
        <MoneyInput label="Valor estimado" value={form.value_cents ?? 0} onChange={(v) => set('value_cents', v)} />
        <Select label="Etapa" value={form.stage} onChange={(e) => set('stage', Number(e.target.value))} options={stages.map((s) => ({ value: s.id, label: s.name }))} />
        <Input label="Próximo contato" type="datetime-local" value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
        {stage?.kind === 'LOST' && <Input label="Motivo da perda" value={form.lost_reason} onChange={(e) => set('lost_reason', e.target.value)} />}
        <Textarea label="Anotações" value={form.notes} onChange={(e) => set('notes', e.target.value)} wrapperClassName="sm:col-span-2" />
      </div>
    </Modal>
  )
}
