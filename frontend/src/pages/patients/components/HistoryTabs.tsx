import { CalendarDays, FileText, Stethoscope } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppointmentDrawer } from '@/components/appointments/AppointmentDrawer'
import { StatusBadge } from '@/components/appointments/StatusBadge'
import { Badge, Button, Card, EmptyState } from '@/components/ui'
import { brl, dateTime } from '@/lib/format'
import type { Appointment, ClinicalDocument, MedicalRecord } from '@/types'

export function AppointmentsTab({ items }: { items: Appointment[] }) {
  const [open, setOpen] = useState<number | null>(null)
  if (!items.length) return <EmptyState icon={<CalendarDays className="size-5" />} title="Nenhuma consulta" />
  return (
    <>
      <Card className="divide-y divide-slate-100">
        {items.map((a) => (
          <button key={a.id} onClick={() => setOpen(a.id)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-slate-50/70">
            <span className="h-9 w-1 rounded-full" style={{ backgroundColor: a.professional_color }} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900">{dateTime(a.starts_at)}</p>
              <p className="truncate text-xs text-slate-500">
                {a.professional_name} · {a.service_name ?? 'Consulta'}
                {a.type === 'TELEMEDICINE' && ' · Teleconsulta'}
              </p>
            </div>
            <span className="text-sm text-slate-600 tabular-nums">{a.package ? 'Pacote' : brl(a.price_cents)}</span>
            <StatusBadge status={a.status} />
          </button>
        ))}
      </Card>
      <AppointmentDrawer appointmentId={open} onClose={() => setOpen(null)} />
    </>
  )
}

const SOAP: [keyof MedicalRecord, string][] = [
  ['subjective', 'Subjetivo'],
  ['objective', 'Objetivo'],
  ['assessment', 'Avaliação'],
  ['plan', 'Plano'],
]

export function RecordsTab({ items, patientId, canRead }: { items: MedicalRecord[]; patientId: number; canRead: boolean }) {
  if (!canRead) return <EmptyState title="Sem acesso ao prontuário" description="Seu cargo não permite ver prontuários." />
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Link to={`/atendimento?patient=${patientId}`}>
          <Button size="sm" icon={<Stethoscope className="size-4" />}>
            Abrir atendimento
          </Button>
        </Link>
      </div>
      {!items.length && <EmptyState icon={<Stethoscope className="size-5" />} title="Nenhuma evolução registrada" />}
      {items.map((r) => (
        <Card key={r.id} className="p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold">{dateTime(r.created_at)}</p>
            <span className="text-xs text-slate-400">· {r.professional_name}</span>
            {r.ai_generated && <Badge tone="violet">Rascunho da IA</Badge>}
            {r.signed_at ? <Badge tone="green">Assinado</Badge> : <Badge tone="amber">Não assinado</Badge>}
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {SOAP.map(([k, label]) => (
              <div key={k}>
                <dt className="text-xs font-medium text-slate-400">{label}</dt>
                <dd className="mt-0.5 text-sm whitespace-pre-line text-slate-700">{String(r[k] || '—')}</dd>
              </div>
            ))}
          </dl>
        </Card>
      ))}
    </div>
  )
}

export function DocumentsTab({ items }: { items: ClinicalDocument[] }) {
  if (!items.length) return <EmptyState icon={<FileText className="size-5" />} title="Nenhum documento emitido" description="Receitas, atestados e pedidos são emitidos na tela de Atendimento." />
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {items.map((d) => (
        <Card key={d.id} className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <Badge tone="blue">{d.type_label}</Badge>
            <span className="text-xs text-slate-400">{dateTime(d.created_at)}</span>
          </div>
          <p className="text-xs text-slate-500">{d.professional_name}</p>
          <pre className="mt-2 max-h-48 overflow-y-auto font-sans text-sm whitespace-pre-wrap text-slate-700">{d.content}</pre>
        </Card>
      ))}
    </div>
  )
}
