import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { professionalsApi, teamApi } from '@/api'
import { Button, Input, Modal, Select, Switch } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import type { Professional } from '@/types'

const COLORS = ['#0e8c77', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#ef4444', '#64748b']

export function ProfessionalModal({ professional: p, onClose }: { professional: Professional | null; onClose: () => void }) {
  const { can } = useAuth()
  const { data: team = [] } = useQuery({ queryKey: ['team'], queryFn: teamApi.list, enabled: can('users:manage') })
  const [form, setForm] = useState({
    name: p?.name ?? '',
    specialty: p?.specialty ?? '',
    council: p?.council ?? '',
    color: p?.color ?? COLORS[0],
    payout_percent: p?.payout_percent ?? 50,
    active: p?.active ?? true,
    user: p?.user ?? null,
  })
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const save = useAction(() => (p ? professionalsApi.update(p.id, form) : professionalsApi.create(form)), {
    success: p ? 'Profissional atualizado' : 'Profissional cadastrado',
    invalidate: [['professionals']],
    onSuccess: onClose,
  })

  return (
    <Modal
      open
      onClose={onClose}
      title={p ? 'Editar profissional' : 'Novo profissional'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!form.name.trim() || !form.specialty.trim()}>Salvar</Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Nome" value={form.name} onChange={(e) => set('name', e.target.value)} wrapperClassName="sm:col-span-2" />
        <Input label="Especialidade" value={form.specialty} onChange={(e) => set('specialty', e.target.value)} />
        <Input label="Conselho (CRM, CRO…)" value={form.council} onChange={(e) => set('council', e.target.value)} />
        <Input label="% de repasse" type="number" min={0} max={100} value={form.payout_percent} onChange={(e) => set('payout_percent', Number(e.target.value))} />
        {can('users:manage') && (
          <Select
            label="Usuário vinculado"
            placeholder="Nenhum"
            value={form.user ?? ''}
            onChange={(e) => set('user', e.target.value ? Number(e.target.value) : null)}
            options={team.map((m) => ({ value: m.id, label: m.name }))}
          />
        )}
        <div className="sm:col-span-2">
          <p className="mb-1.5 text-xs font-medium text-slate-600">Cor na agenda</p>
          <div className="flex flex-wrap items-center gap-2">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => set('color', c)}
                className={`size-7 rounded-full ring-offset-2 transition ${form.color === c ? 'ring-2 ring-slate-400' : ''}`}
                style={{ backgroundColor: c }}
                aria-label={c}
              />
            ))}
            <input type="color" value={form.color} onChange={(e) => set('color', e.target.value)} className="size-7 cursor-pointer rounded-full border-0 bg-transparent" />
          </div>
        </div>
        <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 sm:col-span-2">
          <span className="text-sm font-medium">Ativo (aparece na agenda e no agendamento online)</span>
          <Switch checked={form.active} onChange={(v) => set('active', v)} />
        </label>
      </div>
    </Modal>
  )
}
