import { CalendarDays, Video } from 'lucide-react'
import { Link } from 'react-router-dom'
import { StatusBadge } from '@/components/appointments/StatusBadge'
import { Card, CardHeader, EmptyState } from '@/components/ui'
import { time } from '@/lib/format'
import type { Appointment } from '@/types'

export function TodayAgenda({ items, onOpen }: { items: Appointment[]; onOpen: (id: number) => void }) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title="Agenda de hoje"
        subtitle="Próximos atendimentos"
        action={
          <Link to="/agenda" className="text-xs font-medium text-brand-600 hover:underline">
            Ver agenda
          </Link>
        }
      />
      {items.length === 0 ? (
        <EmptyState icon={<CalendarDays className="size-5" />} title="Nenhum atendimento pendente hoje" />
      ) : (
        <ul className="divide-y divide-slate-100 px-2 pb-2">
          {items.map((a) => (
            <li key={a.id}>
              <button onClick={() => onOpen(a.id)} className="flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left hover:bg-slate-50">
                <span className="w-12 text-sm font-semibold text-slate-900 tabular-nums">{time(a.starts_at)}</span>
                <span className="h-9 w-1 rounded-full" style={{ backgroundColor: a.professional_color }} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 truncate text-sm font-medium text-slate-900">
                    {a.patient_name}
                    {a.type === 'TELEMEDICINE' && <Video className="size-3.5 text-violet-500" />}
                  </span>
                  <span className="block truncate text-xs text-slate-500">
                    {a.service_name ?? 'Consulta'} · {a.professional_name}
                  </span>
                </span>
                <StatusBadge status={a.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
