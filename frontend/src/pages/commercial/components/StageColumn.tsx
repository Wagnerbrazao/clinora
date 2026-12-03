import { Plus } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { brl } from '@/lib/format'
import type { Lead, Stage } from '@/types'
import { LeadCard } from './LeadCard'

interface Props {
  stage: Stage
  leads: Lead[]
  canWrite: boolean
  onDropLead: (leadId: number) => void
  onOpen: (lead: Lead) => void
  onAdd: () => void
}

export function StageColumn({ stage, leads, canWrite, onDropLead, onOpen, onAdd }: Props) {
  const [over, setOver] = useState(false)
  const total = leads.reduce((s, l) => s + l.value_cents, 0)
  return (
    <div
      className={cn('flex w-72 shrink-0 flex-col rounded-2xl bg-slate-100/60 p-2 transition-colors', over && 'bg-brand-50 ring-2 ring-brand-200')}
      onDragOver={(e) => {
        if (!canWrite) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false)
        const id = Number(e.dataTransfer.getData('text/lead'))
        if (id) onDropLead(id)
      }}
    >
      <div className="flex items-start justify-between px-2 pt-1.5 pb-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <span className="size-2 rounded-full" style={{ backgroundColor: stage.color }} />
            {stage.name}
          </p>
          <p className="mt-0.5 pl-4 text-xs text-slate-400 tabular-nums">{brl(total)}</p>
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500">{leads.length}</span>
      </div>
      <div className="scrollbar-thin flex max-h-[calc(100vh-280px)] min-h-24 flex-col gap-2 overflow-y-auto px-0.5 pb-1">
        {leads.map((l) => (
          <LeadCard key={l.id} lead={l} draggable={canWrite} onClick={() => onOpen(l)} />
        ))}
        {canWrite && (
          <button onClick={onAdd} className="flex items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 py-2 text-xs text-slate-400 hover:border-brand-300 hover:text-brand-600">
            <Plus className="size-3.5" /> Adicionar
          </button>
        )}
      </div>
    </div>
  )
}
