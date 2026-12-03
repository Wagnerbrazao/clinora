import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Button, IconButton, Segmented, Select } from '@/components/ui'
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

export function AgendaToolbar({ view, onView, day, onDay, professionals, professional, onProfessional, canCreate, onCreate }: Props) {
  const d = toDate(day)
  const step = view === 'day' ? 1 : 7
  const ws = startOfWeek(d)
  const label = view === 'day' ? dateLong(d) : `${dateShort(ws)} – ${dateShort(addDays(ws, 6))}`
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3">
      <div className="flex items-center gap-1">
        <IconButton onClick={() => onDay(isoDay(addDays(d, -step)))} aria-label="Anterior">
          <ChevronLeft className="size-4" />
        </IconButton>
        <IconButton onClick={() => onDay(isoDay(addDays(d, step)))} aria-label="Próximo">
          <ChevronRight className="size-4" />
        </IconButton>
        <Button variant="secondary" size="sm" onClick={() => onDay(isoDay())}>
          Hoje
        </Button>
      </div>
      <h2 className="text-sm font-semibold text-slate-900 first-letter:uppercase">{label}</h2>
      <input type="date" value={day} onChange={(e) => e.target.value && onDay(e.target.value)} className="h-8 rounded-lg border border-slate-200 px-2 text-xs text-slate-600" />
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {view === 'week' && (
          <Select
            className="h-8 text-xs"
            value={professional ?? ''}
            onChange={(e) => onProfessional(e.target.value ? Number(e.target.value) : null)}
            placeholder="Todos os profissionais"
            options={professionals.map((p) => ({ value: p.id, label: p.name }))}
          />
        )}
        <Segmented value={view} onChange={onView} items={[{ key: 'day', label: 'Dia' }, { key: 'week', label: 'Semana' }]} />
        {canCreate && (
          <Button size="sm" icon={<Plus className="size-4" />} onClick={onCreate}>
            Nova consulta
          </Button>
        )}
      </div>
    </div>
  )
}
