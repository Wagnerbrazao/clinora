import { useQuery } from '@tanstack/react-query'
import { CalendarClock, ExternalLink, FileText, Phone, Stethoscope, Video, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { appointmentsApi } from '@/api'
import { Button, CopyButton, Drawer, Input } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { brl, dateLong, phone, time } from '@/lib/format'
import type { Appointment, AppointmentStatus } from '@/types'
import { ReceiveModal } from './ReceiveModal'
import { RescheduleForm } from './RescheduleForm'
import { StatusBadge } from './StatusBadge'
import { ACTION_LABEL, TRANSITIONS } from './transitions'

interface Props {
  appointmentId: number | null
  onClose: () => void
}

export function AppointmentDrawer({ appointmentId, onClose }: Props) {
  const { data } = useQuery({
    queryKey: ['appointments', 'detail', appointmentId],
    queryFn: () => appointmentsApi.get(appointmentId!),
    enabled: appointmentId !== null,
  })
  return (
    <Drawer open={appointmentId !== null} onClose={onClose} title={data?.patient_name ?? 'Consulta'} subtitle={data ? `${dateLong(data.starts_at)} · ${time(data.starts_at)}–${time(data.ends_at)}` : undefined}>
      {data && <AppointmentDetail key={data.id} appt={data} />}
    </Drawer>
  )
}

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm text-slate-700">
      <span className="text-slate-400">{icon}</span>
      {children}
    </div>
  )
}

function AppointmentDetail({ appt }: { appt: Appointment }) {
  const { can } = useAuth()
  const [rescheduling, setRescheduling] = useState(false)
  const [receiving, setReceiving] = useState(false)
  const [room, setRoom] = useState(appt.room || '')
  const status = useAction(({ target }: { target: AppointmentStatus }) => appointmentsApi.setStatus(appt.id, target, target === 'CALLED' ? room || 'Consultório' : undefined), {
    success: (a) => `Status: ${a.status_label}`,
    invalidate: [['appointments'], ['dashboard'], ['reception']],
  })
  const next = TRANSITIONS[appt.status]
  const writable = can('agenda:write')

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <StatusBadge status={appt.status} />
        {appt.type === 'TELEMEDICINE' && <span className="text-xs font-medium text-violet-600">Teleconsulta</span>}
        {appt.booked_online && <span className="text-xs text-slate-400">· agendada online</span>}
      </div>

      <div className="space-y-2.5">
        <Row icon={<Stethoscope className="size-4" />}>
          <span>
            {appt.professional_name}
            {appt.service_name && <span className="text-slate-400"> · {appt.service_name}</span>}
          </span>
        </Row>
        <Row icon={<Phone className="size-4" />}>{phone(appt.patient_phone)}</Row>
        <Row icon={<Wallet className="size-4" />}>{appt.package ? 'Sessão de pacote' : brl(appt.price_cents)}</Row>
        {appt.room && <Row icon={<CalendarClock className="size-4" />}>Sala: {appt.room}</Row>}
      </div>

      {appt.telemed_url && (
        <div className="rounded-xl border border-violet-100 bg-violet-50/60 p-3">
          <p className="mb-2 flex items-center gap-2 text-xs font-medium text-violet-700">
            <Video className="size-4" /> Link da teleconsulta
          </p>
          <p className="mb-2 truncate text-xs text-slate-600">{appt.telemed_url}</p>
          <div className="flex gap-2">
            <CopyButton text={appt.telemed_url} />
            <a href={appt.telemed_url} target="_blank" rel="noreferrer">
              <Button size="sm" variant="soft" icon={<ExternalLink className="size-3.5" />}>
                Entrar
              </Button>
            </a>
          </div>
        </div>
      )}

      {appt.notes && <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{appt.notes}</p>}

      {writable && next.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-500">Ações</p>
          {next.includes('CALLED') && <Input placeholder="Sala (ex.: Consultório 2)" value={room} onChange={(e) => setRoom(e.target.value)} />}
          <div className="flex flex-wrap gap-2">
            {next.map((t) => (
              <Button
                key={t}
                size="sm"
                variant={t === 'CANCELED' || t === 'NO_SHOW' ? 'danger' : t === next[0] ? 'primary' : 'secondary'}
                loading={status.isPending && status.variables?.target === t}
                onClick={() => status.mutate({ target: t })}
              >
                {ACTION_LABEL[t]}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        {writable && !['COMPLETED', 'IN_PROGRESS'].includes(appt.status) && (
          <Button size="sm" variant="secondary" icon={<CalendarClock className="size-3.5" />} onClick={() => setRescheduling((v) => !v)}>
            Remarcar
          </Button>
        )}
        {can('cash:operate') && appt.price_cents > 0 && (
          <Button size="sm" variant="secondary" icon={<Wallet className="size-3.5" />} onClick={() => setReceiving(true)}>
            Receber no caixa
          </Button>
        )}
        {can('records:read') && (
          <Link to={`/atendimento?patient=${appt.patient}&appointment=${appt.id}&professional=${appt.professional}`}>
            <Button size="sm" variant="secondary" icon={<FileText className="size-3.5" />}>
              Prontuário
            </Button>
          </Link>
        )}
        <Link to={`/pacientes/${appt.patient}`}>
          <Button size="sm" variant="ghost">
            Ver paciente
          </Button>
        </Link>
      </div>
      {rescheduling && <RescheduleForm appt={appt} onDone={() => setRescheduling(false)} />}
      <ReceiveModal appt={receiving ? appt : null} onClose={() => setReceiving(false)} />
    </div>
  )
}
