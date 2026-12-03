import { ArrowLeft, CalendarPlus, Mail, Phone, Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { age, cpf, date, phone } from '@/lib/format'
import type { Patient } from '@/types'

export function PatientHeader({ patient, onNewAppointment }: { patient: Patient; onNewAppointment: () => void }) {
  const { can } = useAuth()
  const years = age(patient.birth_date)
  return (
    <>
      <Link to="/pacientes" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Pacientes
      </Link>
      <Card className="mb-6 flex flex-wrap items-center gap-5 p-6">
        <Avatar name={patient.name} className="size-16 text-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{patient.name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
            {patient.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="size-3.5" /> {phone(patient.phone)}
              </span>
            )}
            {patient.email && (
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-3.5" /> {patient.email}
              </span>
            )}
            {years !== null && <span>{years} anos</span>}
            {patient.cpf && <span>CPF {cpf(patient.cpf)}</span>}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {patient.source && <Badge tone="violet">{patient.source}</Badge>}
            {patient.tags.map((t) => (
              <Badge key={t} tone="blue">
                {t}
              </Badge>
            ))}
            {patient.return_due_at && <Badge tone="amber">Retorno {date(patient.return_due_at)}</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {can('records:read') && (
            <Link to={`/atendimento?patient=${patient.id}`}>
              <Button variant="secondary" icon={<Stethoscope className="size-4" />}>
                Atendimento
              </Button>
            </Link>
          )}
          {can('agenda:write') && (
            <Button icon={<CalendarPlus className="size-4" />} onClick={onNewAppointment}>
              Nova consulta
            </Button>
          )}
        </div>
      </Card>
    </>
  )
}
