import { useQuery } from '@tanstack/react-query'
import { CalendarPlus, Clock, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { waitlistApi } from '@/api'
import { NewAppointmentModal } from '@/components/appointments/NewAppointmentModal'
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, PageLoader, Table, type Column } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { date, phone, relative } from '@/lib/format'
import type { WaitlistEntry } from '@/types'
import { AddWaitlistModal } from './components/AddWaitlistModal'

const PERIOD_LABEL: Record<string, string> = { 'manhã': 'Manhã', tarde: 'Tarde', qualquer: 'Qualquer' }

export default function WaitlistPage() {
  const { can } = useAuth()
  const writable = can('agenda:write')
  const [adding, setAdding] = useState(false)
  const [scheduling, setScheduling] = useState<WaitlistEntry | null>(null)
  const { data = [], isLoading } = useQuery({ queryKey: ['waitlist'], queryFn: waitlistApi.list })
  const remove = useAction((id: number) => waitlistApi.remove(id), { success: 'Removido da lista de espera', invalidate: [['waitlist']] })
  // Encaixado: a entrada sai da lista (o backend marca como cancelada ao remover).
  const fulfil = useAction((id: number) => waitlistApi.remove(id), { invalidate: [['waitlist']] })

  const columns: Column<WaitlistEntry>[] = [
    {
      key: 'patient',
      header: 'Paciente',
      render: (w) => (
        <Link to={`/pacientes/${w.patient}`} className="flex items-center gap-3 hover:text-brand-600">
          <Avatar name={w.patient_name} />
          <div>
            <p className="font-medium text-slate-900">{w.patient_name}</p>
            <p className="text-xs text-slate-400">{phone(w.patient_phone)}</p>
          </div>
        </Link>
      ),
    },
    {
      key: 'pref',
      header: 'Preferência',
      render: (w) => (
        <div>
          <p>{w.professional_name ?? 'Qualquer profissional'}</p>
          <p className="text-xs text-slate-400">{w.service_name ?? 'Qualquer serviço'}</p>
        </div>
      ),
    },
    { key: 'period', header: 'Período', render: (w) => <Badge tone="blue">{PERIOD_LABEL[w.preferred_period] ?? (w.preferred_period || 'Qualquer')}</Badge> },
    { key: 'notes', header: 'Observações', className: 'max-w-xs', render: (w) => <p className="truncate text-slate-500">{w.notes || '—'}</p> },
    {
      key: 'since',
      header: 'Aguardando',
      render: (w) => (
        <span title={date(w.created_at)} className="text-slate-500">
          {relative(w.created_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (w) =>
        writable && (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="soft" icon={<CalendarPlus className="size-3.5" />} onClick={() => setScheduling(w)}>
              Agendar
            </Button>
            <Button size="sm" variant="ghost" aria-label="Remover" loading={remove.isPending && remove.variables === w.id} onClick={() => remove.mutate(w.id)}>
              <Trash2 className="size-4 text-slate-400" />
            </Button>
          </div>
        ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Lista de espera"
        subtitle="Pacientes aguardando um horário. Quando alguém cancelar, a IA sugere o encaixe."
        actions={
          writable && (
            <Button icon={<Plus className="size-4" />} onClick={() => setAdding(true)}>
              Adicionar
            </Button>
          )
        }
      />
      <Card>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table
            columns={columns}
            rows={data}
            rowKey={(w) => w.id}
            empty={
              <EmptyState
                icon={<Clock className="size-5" />}
                title="Ninguém na lista de espera"
                description="Adicione pacientes que querem um horário antes do disponível."
              />
            }
          />
        )}
      </Card>
      <AddWaitlistModal open={adding} onClose={() => setAdding(false)} />
      <NewAppointmentModal
        open={scheduling !== null}
        onClose={() => setScheduling(null)}
        defaults={scheduling ? { patient: { id: scheduling.patient, name: scheduling.patient_name, phone: scheduling.patient_phone }, professional: scheduling.professional } : undefined}
        onCreated={() => scheduling && fulfil.mutate(scheduling.id)}
      />
    </>
  )
}
