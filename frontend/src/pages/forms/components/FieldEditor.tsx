import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { Input, Select } from '@/components/ui'
import type { FormField, FormFieldType } from '@/types'
import { FIELD_TYPES } from './fieldUtils'

interface Props {
  field: FormField
  index: number
  total: number
  onChange: (f: FormField) => void
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}

export function FieldEditor({ field, index, total, onChange, onMove, onRemove }: Props) {
  const btn = 'rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30'
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 md:grid-cols-[minmax(0,1fr)_170px_auto]">
        <Input placeholder="Pergunta" value={field.label} onChange={(e) => onChange({ ...field, label: e.target.value })} />
        <Select wrapperClassName="col-span-2 row-start-2 md:col-span-1 md:row-start-auto" value={field.type} onChange={(e) => onChange({ ...field, type: e.target.value as FormFieldType })} options={FIELD_TYPES} />
        <div className="flex items-center gap-0.5">
          <button type="button" className={btn} disabled={index === 0} onClick={() => onMove(-1)} aria-label="Subir">
            <ArrowUp className="size-4" />
          </button>
          <button type="button" className={btn} disabled={index === total - 1} onClick={() => onMove(1)} aria-label="Descer">
            <ArrowDown className="size-4" />
          </button>
          <button type="button" className={`${btn} hover:text-red-500`} onClick={onRemove} aria-label="Remover">
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      {field.type === 'select' && (
        <Input
          wrapperClassName="mt-2"
          placeholder="Opções separadas por vírgula"
          value={(field.options ?? []).join(', ')}
          onChange={(e) => onChange({ ...field, options: e.target.value.split(',').map((o) => o.trimStart()) })}
        />
      )}
      <label className="mt-2 inline-flex items-center gap-2 text-xs text-slate-500">
        <input type="checkbox" className="accent-brand-500" checked={Boolean(field.required)} onChange={(e) => onChange({ ...field, required: e.target.checked })} />
        Obrigatório
      </label>
    </div>
  )
}
