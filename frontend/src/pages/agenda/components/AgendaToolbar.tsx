import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button, Segmented, Select } from '@/components/ui'
import { addDays, dateLong, dateShort, isoDay, startOfWeek, toDate } from '@/lib/format'
import type { Professional } from '@/types'

export type AgendaView = 'day' | 'week'

interface Props {
  view: AgendaView
  onView: (v: AgendaView) => void
  day: string
  onDay: (d: string) => void
  professionals: Professional[]
  professional: number | null
  onProfessional: (id: number | null) => void
  canCreate: boolean
  onCreate: () => void
}

const navBtn = 'flex size-9 items-center justify-center text-slate-600 transition-colors hover:bg-slate-50 hover:text-ink'

export function AgendaToolbar({ view, onView, day, onDay, professionals, professional, onProfessional, canCreate, onCreate }: Props) {
  const d = toDate(day)
  const step = view === 'day' ? 1 : 7
  const ws = startOfWeek(d)
  const label = view === 'day' ? dateLong(d).replace(/^./, (c) => c.toUpperCase()) : `${dateShort(ws)} – ${dateShort(addDays(ws, 6))}`
  const isToday = day === isoDay()
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-slate-100 px-4 py-3">
      <div className="flex items-center overflow-hidden rounded-xl border border-slate-200 bg-white">
        <button type="button" className={navBtn} onClick={() => onDay(isoDay(addDays(d, -step)))} aria-label={view === 'day' ? 'Dia anterior' : 'Semana anterior'}>
          <ChevronLeft className="size-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => onDay(isoDay())}
          disabled={isToday}
          className="h-9 border-x border-slate-200 px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:text-slate-400 disabled:hover:bg-white"
        >
          Hoje
        </button>
        <button type="button" className={navBtn} onClick={() => onDay(isoDay(addDays(d, step)))} aria-label={view === 'day' ? 'Próximo dia' : 'Próxima semana'}>
          <ChevronRight className="size-[18px]" />
        </button>
      </div>
      <label className="relative flex h-9 cursor-pointer items-center rounded-xl px-2 hover:bg-slate-50" title="Escolher data">
        <span className="font-display text-base font-semibold whitespace-nowrap text-ink">{label}</span>
        <input
          type="date"
          value={day}
          onChange={(e) => e.target.value && onDay(e.target.value)}
          onClick={(e) => e.currentTarget.showPicker?.()}
          aria-label="Escolher data"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:ml-auto sm:w-auto sm:justify-end">
        {view === 'week' && (
          <Select
            aria-label="Profissional"
            className="h-9 text-sm"
            value={professional ?? ''}
            onChange={(e) => onProfessional(e.target.value ? Number(e.target.value) : null)}
            placeholder="Todos os profissionais"
            options={professionals.map((p) => ({ value: p.id, label: p.name }))}
          />
        )}
        <Segmented value={view} onChange={onView} items={[{ key: 'day', label: 'Dia' }, { key: 'week', label: 'Semana' }]} />
        {canCreate && (
          <Button size="sm" className="h-9" icon={<Plus className="size-4" />} onClick={onCreate}>
            Nova consulta
          </Button>
        )}
      </div>
    </div>
  )
}
