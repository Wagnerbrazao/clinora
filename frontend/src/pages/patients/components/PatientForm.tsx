import { useState } from 'react'
import { Button, Input, Select, Textarea } from '@/components/ui'
import { maskPhone } from '@/lib/format'
import type { Patient, PatientInput } from '@/types'

const SOURCES = ['Instagram', 'Google', 'Indicação', 'WhatsApp', 'Facebook', 'Site', 'Convênio', 'Outro']

interface Props {
  initial?: Partial<Patient>
  loading?: boolean
  submitLabel?: string
  disabled?: boolean
  onSubmit: (data: PatientInput) => void
  onCancel?: () => void
}

/** Formulário de dados cadastrais do paciente (criação e edição). */
export function PatientForm({ initial, loading, submitLabel = 'Salvar', disabled, onSubmit, onCancel }: Props) {
  const [f, setF] = useState({
    name: initial?.name ?? '',
    phone: initial?.phone ?? '',
    email: initial?.email ?? '',
    cpf: initial?.cpf ?? '',
    birth_date: initial?.birth_date ?? '',
    gender: initial?.gender ?? '',
    source: initial?.source ?? '',
    tags: (initial?.tags ?? []).join(', '),
    notes: initial?.notes ?? '',
  })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))

  const submit = () =>
    onSubmit({
      ...f,
      birth_date: f.birth_date || null,
      tags: f.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    })

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-2">
        <Input label="Nome completo" value={f.name} onChange={set('name')} required wrapperClassName="sm:col-span-2" />
        <Input label="WhatsApp" placeholder="(11) 99999-9999" inputMode="tel" value={maskPhone(f.phone)} onChange={(e) => set('phone')({ target: { value: e.target.value.replace(/\D/g, '').slice(0, 11) } })} />
        <Input label="E-mail" type="email" value={f.email} onChange={set('email')} />
        <Input label="CPF" value={f.cpf} onChange={set('cpf')} />
        <Input label="Data de nascimento" type="date" value={f.birth_date} onChange={set('birth_date')} />
        <Select
          label="Gênero"
          placeholder="Não informado"
          value={f.gender}
          onChange={set('gender')}
          options={['Feminino', 'Masculino', 'Outro'].map((g) => ({ value: g, label: g }))}
        />
        <Select label="Origem" placeholder="Não informada" value={f.source} onChange={set('source')} options={SOURCES.map((s) => ({ value: s, label: s }))} />
        <Input label="Etiquetas" hint="Separe por vírgula (ex.: estética, vip)" value={f.tags} onChange={set('tags')} wrapperClassName="sm:col-span-2" />
        <Textarea label="Observações" value={f.notes} onChange={set('notes')} wrapperClassName="sm:col-span-2" />
      </fieldset>
      {!disabled && (
        <div className="flex justify-end gap-2">
          {onCancel && (
            <Button variant="secondary" onClick={onCancel}>
              Cancelar
            </Button>
          )}
          <Button type="submit" loading={loading} disabled={f.name.trim().length < 2}>
            {submitLabel}
          </Button>
        </div>
      )}
    </form>
  )
}
