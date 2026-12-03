import { useState } from 'react'
import { servicesApi } from '@/api'
import { Button, Input, Modal, MoneyInput, Switch } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { Service } from '@/types'

export function ServiceModal({ service: s, onClose }: { service: Service | null; onClose: () => void }) {
  const [form, setForm] = useState({
    name: s?.name ?? '',
    duration_min: s?.duration_min ?? 30,
    price_cents: s?.price_cents ?? 0,
    return_in_days: s?.return_in_days ?? null,
    active: s?.active ?? true,
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const save = useAction(() => (s ? servicesApi.update(s.id, form) : servicesApi.create(form)), {
    success: s ? 'Serviço atualizado' : 'Serviço cadastrado',
    invalidate: [['services']],
    onSuccess: onClose,
  })
  return (
    <Modal
      open
      onClose={onClose}
      title={s ? 'Editar serviço' : 'Novo serviço'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!form.name.trim() || form.duration_min < 5}>Salvar</Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Nome" placeholder="Ex.: Consulta dermatológica" value={form.name} onChange={(e) => set('name', e.target.value)} wrapperClassName="sm:col-span-2" />
        <Input label="Duração (min)" type="number" min={5} step={5} value={form.duration_min} onChange={(e) => set('duration_min', Number(e.target.value))} />
        <MoneyInput label="Preço" value={form.price_cents} onChange={(v) => set('price_cents', v)} />
        <Input
          label="Sugerir retorno em (dias)"
          type="number"
          min={0}
          placeholder="Sem retorno"
          value={form.return_in_days ?? ''}
          onChange={(e) => set('return_in_days', e.target.value ? Number(e.target.value) : null)}
          hint="Ao concluir, o paciente entra na lista de retornos."
          wrapperClassName="sm:col-span-2"
        />
        <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 sm:col-span-2">
          <span className="text-sm font-medium">Ativo (disponível para agendar)</span>
          <Switch checked={form.active} onChange={(v) => set('active', v)} />
        </label>
      </div>
    </Modal>
  )
}
