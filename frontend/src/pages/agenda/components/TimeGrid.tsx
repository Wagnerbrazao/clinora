import type { MouseEvent, ReactNode } from 'react'
import { useNow } from '@/hooks/useNow'
import { cn } from '@/lib/cn'
import { isoDay } from '@/lib/format'
import type { Appointment } from '@/types'
import { AppointmentBlock } from './AppointmentBlock'
import { placeInLanes } from './layout'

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
  /** `time` é o horário clicado, arredondado para meia hora (HH:MM). */
  onEmptyClick?: (col: GridColumn, time: string) => void
}

export const HOUR_PX = 72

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

  const clickAt = (c: GridColumn) => (e: MouseEvent<HTMLDivElement>) => {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top
    const min = Math.min(Math.max(startHour * 60 + Math.floor((y / HOUR_PX) * 2) * 30, startHour * 60), endHour * 60 - 30)
    onEmptyClick?.(c, `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`)
  }

  return (
    <div style={{ minWidth: 56 + columns.length * 140 }}>
      <div className="sticky top-0 z-30 flex border-b border-slate-200 bg-white">
        <div className="sticky left-0 z-10 w-14 shrink-0 bg-white" />
        {columns.map((c) => (
          <div key={c.key} className={cn('min-w-[140px] flex-1 basis-0 border-l border-slate-100 px-3 py-3')}>
            {c.header}
          </div>
        ))}
      </div>
      <div className="relative flex pt-3 pb-2">
        <div className="sticky left-0 z-20 w-14 shrink-0 bg-white">
          {hours.map((h) => (
            <div key={h} className="relative text-right text-[11px] text-slate-400 tabular-nums" style={{ height: HOUR_PX }}>
              <span className="absolute -top-2 right-2">{String(h).padStart(2, '0')}:00</span>
            </div>
          ))}
        </div>
        {columns.map((c) => (
          <div
            key={c.key}
            data-agenda-col className={cn('relative min-w-[140px] flex-1 basis-0 border-l border-slate-100', onEmptyClick && 'cursor-pointer')}
            style={{ height }}
            onClick={onEmptyClick ? clickAt(c) : undefined}
          >
            {hours.map((h) => (
              <div key={h} className="border-t border-slate-100" style={{ height: HOUR_PX }}>
                <div className={cn('h-1/2 border-b border-dashed border-slate-100/70', onEmptyClick && 'hover:bg-brand-50/50')} />
                <div className={cn('h-1/2', onEmptyClick && 'hover:bg-brand-50/50')} />
              </div>
            ))}
            {placeInLanes(c.items).map(({ appt: a, lane, lanes }) => {
              const top = ((minutesOf(a.starts_at) - startHour * 60) / 60) * HOUR_PX
              const h = ((new Date(a.ends_at).getTime() - new Date(a.starts_at).getTime()) / 3_600_000) * HOUR_PX
              return <AppointmentBlock key={a.id} appt={a} top={top} height={h} lane={lane} lanes={lanes} showProfessional={showProfessional} onClick={() => onOpen(a.id)} />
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
