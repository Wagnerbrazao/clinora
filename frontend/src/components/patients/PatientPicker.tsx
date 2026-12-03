import { Search, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { patientsApi } from '@/api'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { Spinner } from '@/components/ui/Spinner'
import { toast } from '@/components/ui/toastStore'
import { usePatientSearch } from '@/hooks/useLookups'
import { phone } from '@/lib/format'

export interface PickedPatient {
  id: number
  name: string
  phone?: string
}

interface Props {
  label?: string
  value: PickedPatient | null
  onChange: (p: PickedPatient | null) => void
  allowCreate?: boolean
}

/** Busca de paciente com criação rápida (nome + telefone). */
export function PatientPicker({ label = 'Paciente', value, onChange, allowCreate = true }: Props) {
  const [term, setTerm] = useState('')
  const [creating, setCreating] = useState(false)
  const [newPhone, setNewPhone] = useState('')
  const [saving, setSaving] = useState(false)
  const { data, isFetching } = usePatientSearch(term)

  if (value) {
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-slate-600">{label}</span>
        <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2">
          <Avatar name={value.name} className="size-6 text-[10px]" />
          <span className="flex-1 truncate text-sm font-medium">{value.name}</span>
          {value.phone && <span className="text-xs text-slate-400">{phone(value.phone)}</span>}
          <button type="button" onClick={() => onChange(null)} className="rounded p-1 text-slate-400 hover:bg-slate-200" aria-label="Trocar paciente">
            <X className="size-4" />
          </button>
        </div>
      </div>
    )
  }

  if (creating) {
    const save = async () => {
      setSaving(true)
      try {
        const p = await patientsApi.create({ name: term.trim(), phone: newPhone })
        onChange({ id: p.id, name: p.name, phone: p.phone })
        toast.success('Paciente cadastrado')
        setCreating(false)
      } catch (e) {
        toast.error((e as Error).message)
      } finally {
        setSaving(false)
      }
    }
    return (
      <div className="space-y-2 rounded-xl border border-dashed border-brand-200 bg-brand-50/40 p-3">
        <p className="text-xs font-medium text-brand-700">Novo paciente</p>
        <div className="grid grid-cols-2 gap-2">
          <Input placeholder="Nome completo" value={term} onChange={(e) => setTerm(e.target.value)} />
          <Input placeholder="WhatsApp (DDD)" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="ghost" onClick={() => setCreating(false)}>
            Cancelar
          </Button>
          <Button size="sm" onClick={save} loading={saving} disabled={term.trim().length < 2}>
            Cadastrar
          </Button>
        </div>
      </div>
    )
  }

  const results = (data ?? []).slice(0, 6)
  return (
    <div className="relative">
      <Input
        label={label}
        placeholder="Buscar por nome, telefone ou CPF"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        leading={isFetching ? <Spinner className="size-4" /> : <Search className="size-4" />}
      />
      {term.trim().length > 0 && (
        <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          {results.map((p) => (
            <button
              type="button"
              key={p.id}
              onClick={() => onChange({ id: p.id, name: p.name, phone: p.phone })}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50"
            >
              <Avatar name={p.name} className="size-6 text-[10px]" />
              <span className="flex-1 truncate">{p.name}</span>
              <span className="text-xs text-slate-400">{phone(p.phone)}</span>
            </button>
          ))}
          {!results.length && !isFetching && <p className="px-3 py-2 text-sm text-slate-400">Nenhum paciente encontrado</p>}
          {allowCreate && !isFetching && (
            <button type="button" onClick={() => setCreating(true)} className="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50">
              <UserPlus className="size-4" /> Cadastrar “{term.trim()}”
            </button>
          )}
        </div>
      )}
    </div>
  )
}
