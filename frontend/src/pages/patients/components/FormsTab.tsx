import { useQuery } from '@tanstack/react-query'
import { ClipboardList, Send } from 'lucide-react'
import { useState } from 'react'
import { formsApi } from '@/api'
import { Badge, Button, Card, CopyButton, EmptyState, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { dateTime } from '@/lib/format'
import type { FormResponse } from '@/types'

function answerText(v: unknown): string {
  if (v === true) return 'Sim'
  if (v === false) return 'Não'
  if (v === null || v === undefined || v === '') return '—'
  return String(v)
}

export function FormsTab({ patientId, items, canSend }: { patientId: number; items: FormResponse[]; canSend: boolean }) {
  const { data: templates = [] } = useQuery({ queryKey: ['forms'], queryFn: formsApi.list, enabled: canSend })
  const [template, setTemplate] = useState<number | null>(null)
  const [link, setLink] = useState<string | null>(null)
  const [open, setOpen] = useState<number | null>(null)
  const send = useAction((id: number) => formsApi.send(id, patientId), {
    success: 'Formulário enviado ao paciente',
    invalidate: [['patients', patientId]],
    onSuccess: (r) => setLink(r.url ?? `${window.location.origin}/formulario/${r.token}`),
  })

  return (
    <div className="space-y-4">
      {canSend && (
        <Card className="flex flex-wrap items-end gap-3 p-4">
          <Select
            label="Enviar formulário"
            placeholder="Escolha o modelo"
            wrapperClassName="min-w-60 flex-1"
            value={template ?? ''}
            onChange={(e) => setTemplate(e.target.value ? Number(e.target.value) : null)}
            options={templates.filter((t) => t.active).map((t) => ({ value: t.id, label: t.name }))}
          />
          <Button icon={<Send className="size-4" />} disabled={!template} loading={send.isPending} onClick={() => template && send.mutate(template)}>
            Enviar
          </Button>
          {link && (
            <div className="flex w-full items-center gap-2 rounded-xl bg-brand-50/60 p-3">
              <span className="flex-1 truncate text-xs text-slate-600">{link}</span>
              <CopyButton text={link} label="Copiar link" />
            </div>
          )}
        </Card>
      )}
      {!items.length && <EmptyState icon={<ClipboardList className="size-5" />} title="Nenhum formulário enviado" />}
      {items.map((r) => (
        <Card key={r.id} className="p-5">
          <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(open === r.id ? null : r.id)}>
            <div>
              <p className="text-sm font-semibold">{r.template_name}</p>
              <p className="text-xs text-slate-400">Enviado {dateTime(r.created_at)}</p>
            </div>
            {r.submitted_at ? <Badge tone="green">Respondido</Badge> : <Badge tone="amber">Aguardando</Badge>}
          </button>
          {open === r.id && r.answers && (
            <dl className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              {Object.entries(r.answers).map(([k, v]) => (
                <div key={k} className="grid grid-cols-[180px_1fr] gap-3 text-sm">
                  <dt className="text-slate-400">{k}</dt>
                  <dd className="text-slate-700">{answerText(v)}</dd>
                </div>
              ))}
              {r.signed_name && <p className="pt-2 text-xs text-slate-500">Assinado eletronicamente por <b>{r.signed_name}</b> em {dateTime(r.submitted_at)}</p>}
            </dl>
          )}
          {open === r.id && !r.submitted_at && (
            <div className="mt-3 flex items-center gap-2">
              <span className="truncate text-xs text-slate-500">{`${window.location.origin}/formulario/${r.token}`}</span>
              <CopyButton text={`${window.location.origin}/formulario/${r.token}`} label="Copiar link" />
            </div>
          )}
        </Card>
      ))}
    </div>
  )
}
