import { Input, Select, Textarea } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { FormField } from '@/types'

interface Props {
  field: FormField
  value: unknown
  error?: boolean
  onChange: (v: unknown) => void
}

function Label({ field }: { field: FormField }) {
  return (
    <span className="text-sm font-medium text-slate-800">
      {field.label}
      {field.required && <span className="ml-0.5 text-red-500">*</span>}
    </span>
  )
}

/** Renderiza um campo do formulário público conforme o tipo. */
export function FormFieldInput({ field, value, error, onChange }: Props) {
  const errorCls = error ? 'border-red-300' : ''
  switch (field.type) {
    case 'textarea':
      return <Textarea label={<Label field={field} />} rows={3} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} className={errorCls} />
    case 'select':
      return (
        <Select
          label={<Label field={field} />}
          placeholder="Selecione"
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
          options={(field.options ?? []).map((o) => ({ value: o, label: o }))}
          className={errorCls}
        />
      )
    case 'yesno':
      return (
        <div className="flex flex-col gap-2">
          <Label field={field} />
          <div className="flex gap-2">
            {[
              { v: true, l: 'Sim' },
              { v: false, l: 'Não' },
            ].map((o) => (
              <button
                type="button"
                key={o.l}
                onClick={() => onChange(o.v)}
                className={cn(
                  'h-10 min-w-24 rounded-full border px-5 text-sm font-medium transition-colors',
                  value === o.v ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300',
                  error && value === undefined && 'border-red-300',
                )}
              >
                {o.l}
              </button>
            ))}
          </div>
        </div>
      )
    case 'consent':
      return (
        <label className={cn('flex cursor-pointer items-start gap-3 rounded-xl border bg-slate-50/60 p-4', error ? 'border-red-300' : 'border-slate-200')}>
          <input type="checkbox" className="mt-0.5 size-4 accent-brand-500" checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          <Label field={field} />
        </label>
      )
    default:
      return <Input label={<Label field={field} />} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} className={errorCls} />
  }
}

