import { Globe, Video } from 'lucide-react'
import { cn } from '@/lib/cn'
import { time } from '@/lib/format'
import { APPOINTMENT_STATUS } from '@/lib/labels'
import type { Appointment } from '@/types'

interface Props {
  appt: Appointment
  top: number
  height: number
  showProfessional?: boolean
  onClick: () => void
}

export function AppointmentBlock({ appt, top, height, showProfessional, onClick }: Props) {
  const s = APPOINTMENT_STATUS[appt.status]
  const muted = appt.status === 'CANCELED' || appt.status === 'NO_SHOW'
  const compact = height < 40
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      title={`${appt.patient_name} · ${s.label}`}
      className={cn(
        'absolute inset-x-1 overflow-hidden rounded-lg border-l-[3px] px-2 text-left transition-shadow hover:z-10 hover:shadow-md',
        compact ? 'py-0.5' : 'py-1.5',
        muted && 'opacity-55',
      )}
      style={{ top, height: Math.max(height - 2, 18), backgroundColor: `${s.color}1f`, borderLeftColor: s.color }}
    >
      <p className={cn('flex items-center gap-1 truncate text-xs font-semibold text-slate-800', appt.status === 'CANCELED' && 'line-through')}>
        {appt.type === 'TELEMEDICINE' && <Video className="size-3 shrink-0 text-violet-600" />}
        {appt.booked_online && <Globe className="size-3 shrink-0 text-brand-500" />}
        <span className="truncate">{appt.patient_name}</span>
      </p>
      {!compact && (
        <p className="truncate text-[11px] text-slate-500">
          {time(appt.starts_at)} · {showProfessional ? appt.professional_name : (appt.service_name ?? s.label)}
        </p>
      )}
    </button>
  )
}
