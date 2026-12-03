import { useQuery } from '@tanstack/react-query'
import { CalendarPlus, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { patientsApi } from '@/api'
import { NewAppointmentModal } from '@/components/appointments/NewAppointmentModal'
import type { PickedPatient } from '@/components/patients/PatientPicker'
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, PageLoader, Table } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { date, isoDay, phone, toDate } from '@/lib/format'

function daysUntil(d: string): number {
  return Math.round((toDate(d).getTime() - toDate(isoDay()).getTime()) / 86400000)
}

export default function ReturnsPage() {
  const { can } = useAuth()
  const [booking, setBooking] = useState<PickedPatient | null>(null)
  const { data = [], isLoading } = useQuery({ queryKey: ['patients', 'returns'], queryFn: patientsApi.returns })
  return (
    <>
      <PageHeader title="Retornos" subtitle="Pacientes com retorno previsto nos próximos 30 dias" />
      <Card>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table
            rows={data}
            rowKey={(p) => p.id}
            empty={<EmptyState icon={<RotateCcw className="size-5" />} title="Nenhum retorno previsto" description="Retornos são sugeridos ao concluir consultas de serviços com prazo de retorno." />}
            columns={[
              { key: 'n', header: 'Paciente', render: (p) => <Link to={`/pacientes/${p.id}`} className="flex items-center gap-2.5 font-medium text-slate-900 hover:text-brand-600"><Avatar name={p.name} />{p.name}</Link> },
              { key: 'ph', header: 'Telefone', render: (p) => phone(p.phone) },
              {
                key: 'd',
                header: 'Retorno previsto',
                render: (p) => {
                  const n = daysUntil(p.return_due_at!)
                  return (
                    <span className="flex items-center gap-2">
                      {date(p.return_due_at)}
                      <Badge tone={n <= 3 ? 'amber' : 'gray'}>{n === 0 ? 'hoje' : `em ${n} dia${n === 1 ? '' : 's'}`}</Badge>
                    </span>
                  )
                },
              },
              {
                key: 'a',
                header: '',
                align: 'right',
                render: (p) =>
                  can('agenda:write') && (
                    <Button size="sm" variant="soft" icon={<CalendarPlus className="size-3.5" />} onClick={() => setBooking({ id: p.id, name: p.name, phone: p.phone })}>
                      Agendar
                    </Button>
                  ),
              },
            ]}
          />
        )}
      </Card>
      <NewAppointmentModal open={!!booking} onClose={() => setBooking(null)} defaults={{ patient: booking }} />
    </>
  )
}
