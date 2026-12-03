import { Globe, Video } from 'lucide-react'
import { cn } from '@/lib/cn'
import { time } from '@/lib/format'
import { APPOINTMENT_STATUS } from '@/lib/labels'
import type { Appointment } from '@/types'

interface Props {
  appt: Appointment
  top: number
  height: number
  lane?: number
  lanes?: number
  showProfessional?: boolean
  onClick: () => void
}

export function AppointmentBlock({ appt, top, height, lane = 0, lanes = 1, showProfessional, onClick }: Props) {
  const s = APPOINTMENT_STATUS[appt.status]
  const muted = appt.status === 'CANCELED' || appt.status === 'NO_SHOW'
  const compact = height < 44
  const detail = showProfessional ? appt.professional_name : (appt.service_name ?? s.label)
  return (
    <button
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      title={`${time(appt.starts_at)} · ${appt.patient_name} · ${detail} · ${s.label}`}
      className={cn(
        'absolute overflow-hidden rounded-lg border-l-[3px] bg-white px-2 text-left ring-1 ring-white transition-shadow hover:z-10 hover:shadow-md',
        compact ? 'py-0.5' : 'py-1.5',
        muted && 'opacity-60',
      )}
      style={{
        top,
        height: Math.max(height - 2, 20),
        left: `calc(${(lane / lanes) * 100}% + 3px)`,
        width: `calc(${100 / lanes}% - 6px)`,
        backgroundImage: `linear-gradient(${s.color}24, ${s.color}24)`,
        borderLeftColor: s.color,
      }}
    >
      <p className={cn('flex items-center gap-1 text-xs leading-tight font-semibold text-slate-800', appt.status === 'CANCELED' && 'line-through')}>
        {compact && lanes === 1 && <span className="shrink-0 font-medium text-slate-500 tabular-nums">{time(appt.starts_at)}</span>}
        {appt.type === 'TELEMEDICINE' && <Video className="size-3 shrink-0 text-violet-600" />}
        {appt.booked_online && <Globe className="size-3 shrink-0 text-brand-500" />}
        <span className="truncate">{appt.patient_name}</span>
      </p>
      {!compact && (
        <p className="mt-0.5 truncate text-[11px] text-slate-500">
          <span className="tabular-nums">{time(appt.starts_at)}</span> · {detail}
        </p>
      )}
    </button>
  )
}
