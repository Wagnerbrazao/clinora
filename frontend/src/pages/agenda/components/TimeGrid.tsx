import type { ReactNode } from 'react'
import { useNow } from '@/hooks/useNow'
import { cn } from '@/lib/cn'
import { isoDay } from '@/lib/format'
import type { Appointment } from '@/types'
import { AppointmentBlock } from './AppointmentBlock'

export interface GridColumn {
  key: string
  header: ReactNode
  date: string // YYYY-MM-DD
  professional?: number
  items: Appointment[]
}

interface Props {
  columns: GridColumn[]
  startHour: number
  endHour: number
  showProfessional?: boolean
  onOpen: (id: number) => void
  onEmptyClick?: (col: GridColumn) => void
}

const HOUR_PX = 72

function minutesOf(iso: string) {
  const d = new Date(iso)
  return d.getHours() * 60 + d.getMinutes()
}

/** Grade de horários com uma coluna por profissional (dia) ou por dia (semana). */
export function TimeGrid({ columns, startHour, endHour, showProfessional, onOpen, onEmptyClick }: Props) {
  const now = useNow(60_000)
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i)
  const height = hours.length * HOUR_PX
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const nowTop = ((nowMin - startHour * 60) / 60) * HOUR_PX
  const today = isoDay(now)

  return (
    <div className="min-w-fit" style={{ minWidth: 64 + columns.length * 150 }}>
        <div className="sticky top-0 z-20 flex border-b border-slate-200 bg-white">
          <div className="w-16 shrink-0" />
          {columns.map((c) => (
            <div key={c.key} className="min-w-[150px] flex-1 border-l border-slate-100 px-3 py-3">
              {c.header}
            </div>
          ))}
        </div>
        <div className="relative mt-3 mb-2 flex" style={{ height }}>
          <div className="w-16 shrink-0">
            {hours.map((h) => (
              <div key={h} className="relative text-right text-[11px] text-slate-400 tabular-nums" style={{ height: HOUR_PX }}>
                <span className="absolute -top-2 right-2">{String(h).padStart(2, '0')}:00</span>
              </div>
            ))}
          </div>
          {columns.map((c) => (
            <div
              key={c.key}
              className={cn('relative min-w-[150px] flex-1 border-l border-slate-100', onEmptyClick && 'cursor-copy', c.date === today && columns.length > 1 && !c.professional && 'bg-brand-50/30')}
              onClick={onEmptyClick ? () => onEmptyClick(c) : undefined}
            >
              {hours.map((h) => (
                <div key={h} className="border-t border-slate-100" style={{ height: HOUR_PX }}>
                  <div className="h-1/2 border-b border-dashed border-slate-50" />
                </div>
              ))}
              {c.items.map((a) => {
                const top = ((minutesOf(a.starts_at) - startHour * 60) / 60) * HOUR_PX
                const h = ((new Date(a.ends_at).getTime() - new Date(a.starts_at).getTime()) / 3_600_000) * HOUR_PX
                return <AppointmentBlock key={a.id} appt={a} top={top} height={h} showProfessional={showProfessional} onClick={() => onOpen(a.id)} />
              })}
              {c.date === today && nowTop > 0 && nowTop < height && (
                <div className="pointer-events-none absolute inset-x-0 z-10 flex items-center" style={{ top: nowTop }}>
                  <span className="-ml-1 size-2 rounded-full bg-red-500" />
                  <span className="h-px flex-1 bg-red-400" />
                </div>
              )}
            </div>
          ))}
        </div>
    </div>
  )
}
