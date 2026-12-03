import { Plus, Save, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { formsApi } from '@/api'
import { Button, Card, Input, Switch } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { FormField, FormTemplate } from '@/types'
import { FieldEditor } from './FieldEditor'
import { slugify } from './fieldUtils'

interface Props {
  template: FormTemplate | null
  onSaved: (t: FormTemplate | null) => void
  onSend: (t: FormTemplate) => void
}

/** Ids únicos derivados do rótulo; mantém o id original de campos já existentes. */
function withIds(fields: FormField[], original: Set<string>): FormField[] {
  const used = new Set<string>()
  return fields.map((f) => {
    let id = original.has(f.id) && !used.has(f.id) ? f.id : slugify(f.label)
    let n = 2
    while (used.has(id)) id = `${slugify(f.label)}_${n++}`
    used.add(id)
    return { ...f, id, label: f.label.trim(), options: f.type === 'select' ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : undefined }
  })
}

export function TemplateBuilder({ template, onSaved, onSend }: Props) {
  const [name, setName] = useState(template?.name ?? '')
  const [active, setActive] = useState(template?.active ?? true)
  const [fields, setFields] = useState<FormField[]>(template?.fields ?? [])
  const original = new Set((template?.fields ?? []).map((f) => f.id))

  const save = useAction(
    () => {
      const data = { name, active, fields: withIds(fields, original) }
      return template ? formsApi.update(template.id, data) : formsApi.create(data)
    },
    { success: 'Formulário salvo', invalidate: [['forms']], onSuccess: onSaved },
  )
  const remove = useAction(() => formsApi.remove(template!.id), { success: 'Formulário excluído', invalidate: [['forms']], onSuccess: () => onSaved(null) })

  const update = (i: number, f: FormField) =>
    setFields((l) => l.map((x, idx) => (idx === i ? { ...f, id: original.has(x.id) ? x.id : slugify(f.label) } : x)))
  const move = (i: number, dir: -1 | 1) =>
    setFields((l) => {
      const next = [...l]
      ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
      return next
    })
  const valid = name.trim().length >= 2 && fields.length > 0 && fields.every((f) => f.label.trim())

  return (
    <Card className="p-5">
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Input label="Nome do formulário" value={name} onChange={(e) => setName(e.target.value)} wrapperClassName="min-w-60 flex-1" />
        <label className="flex h-10 items-center gap-2 text-sm text-slate-600">
          <Switch checked={active} onChange={setActive} label="Ativo" /> Ativo
        </label>
      </div>
      <div className="space-y-2">
        {fields.map((f, i) => (
          <FieldEditor key={i} field={f} index={i} total={fields.length} onChange={(nf) => update(i, nf)} onMove={(d) => move(i, d)} onRemove={() => setFields((l) => l.filter((_, idx) => idx !== i))} />
        ))}
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="mt-3"
        icon={<Plus className="size-3.5" />}
        onClick={() => setFields((l) => [...l, { id: `campo_${l.length + 1}`, label: '', type: 'text' }])}
      >
        Adicionar pergunta
      </Button>
      <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
        {template && (
          <>
            <Button variant="danger" icon={<Trash2 className="size-4" />} loading={remove.isPending} onClick={() => remove.mutate()}>
              Excluir
            </Button>
            <Button variant="secondary" icon={<Send className="size-4" />} onClick={() => onSend(template)}>
              Enviar ao paciente
            </Button>
          </>
        )}
        <Button icon={<Save className="size-4" />} loading={save.isPending} disabled={!valid} onClick={() => save.mutate()}>
          Salvar
        </Button>
      </div>
    </Card>
  )
}
