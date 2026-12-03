import { Clock, DoorOpen, Video, Wallet } from 'lucide-react'
import { Button } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { relative, time } from '@/lib/format'
import type { Appointment, AppointmentStatus } from '@/types'

interface Props {
  appt: Appointment
  busy: boolean
  onStatus: (a: Appointment, s: AppointmentStatus) => void
  onCall: (a: Appointment) => void
  onReceive: (a: Appointment) => void
  onOpen: (a: Appointment) => void
}

export function ReceptionCard({ appt, busy, onStatus, onCall, onReceive, onOpen }: Props) {
  const { can } = useAuth()
  const operate = can('agenda:write')
  const s = appt.status
  return (
    <div className="animate-fade-in rounded-xl border border-slate-200/80 bg-white p-3 shadow-sm shadow-slate-200/40">
      <button onClick={() => onOpen(appt)} className="block w-full text-left">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-900 tabular-nums">{time(appt.starts_at)}</span>
          <span className="h-1.5 w-6 rounded-full" style={{ backgroundColor: appt.professional_color }} />
        </div>
        <p className="mt-1.5 flex items-center gap-1 truncate text-sm font-medium text-slate-900">
          {appt.type === 'TELEMEDICINE' && <Video className="size-3.5 text-violet-500" />}
          {appt.patient_name}
        </p>
        <p className="truncate text-xs text-slate-500">
          {appt.service_name ?? 'Consulta'} · {appt.professional_name}
        </p>
        {s === 'CHECKED_IN' && appt.checked_in_at && (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-amber-600">
            <Clock className="size-3" /> chegou {relative(appt.checked_in_at)}
          </p>
        )}
        {s === 'CALLED' && (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-violet-600">
            <DoorOpen className="size-3" /> {appt.room || 'Consultório'}
          </p>
        )}
      </button>
      {operate && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(s === 'SCHEDULED' || s === 'CONFIRMED') && (
            <>
              <Button size="sm" className="flex-1" loading={busy} onClick={() => onStatus(appt, 'CHECKED_IN')}>
                Check-in
              </Button>
              <Button size="sm" variant="ghost" className="text-red-500" disabled={busy} onClick={() => onStatus(appt, 'NO_SHOW')}>
                Faltou
              </Button>
            </>
          )}
          {s === 'CHECKED_IN' && (
            <>
              <Button size="sm" className="flex-1" disabled={busy} onClick={() => onCall(appt)}>
                Chamar
              </Button>
              <Button size="sm" variant="secondary" loading={busy} onClick={() => onStatus(appt, 'IN_PROGRESS')}>
                Iniciar
              </Button>
            </>
          )}
          {s === 'CALLED' && (
            <>
              <Button size="sm" className="flex-1" loading={busy} onClick={() => onStatus(appt, 'IN_PROGRESS')}>
                Iniciar
              </Button>
              <Button size="sm" variant="secondary" disabled={busy} onClick={() => onCall(appt)}>
                Rechamar
              </Button>
            </>
          )}
          {s === 'IN_PROGRESS' && (
            <Button size="sm" className="flex-1" loading={busy} onClick={() => onStatus(appt, 'COMPLETED')}>
              Concluir
            </Button>
          )}
          {s === 'COMPLETED' && can('cash:operate') && appt.price_cents > 0 && (
            <Button size="sm" variant="soft" className="flex-1" icon={<Wallet className="size-3.5" />} onClick={() => onReceive(appt)}>
              Receber no caixa
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
