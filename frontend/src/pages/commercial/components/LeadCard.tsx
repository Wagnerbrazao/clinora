import { CalendarClock, Tag, User } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/cn'
import { brl, dateShort, time } from '@/lib/format'
import type { Lead } from '@/types'

const SOURCE_COLORS: Record<string, string> = {
  instagram: 'bg-pink-50 text-pink-600',
  whatsapp: 'bg-emerald-50 text-emerald-600',
  indicação: 'bg-amber-50 text-amber-700',
  indicacao: 'bg-amber-50 text-amber-700',
  google: 'bg-sky-50 text-sky-700',
  site: 'bg-violet-50 text-violet-700',
}

interface Props {
  lead: Lead
  draggable: boolean
  onClick: () => void
}

export function LeadCard({ lead, draggable, onClick }: Props) {
  const [now] = useState(() => Date.now())
  const overdue = lead.next_follow_up_at && new Date(lead.next_follow_up_at).getTime() < now
  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/lead', String(lead.id))
        e.dataTransfer.effectAllowed = 'move'
      }}
      onClick={onClick}
      className={cn('group rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm shadow-slate-200/40 transition-shadow hover:shadow-md', draggable && 'cursor-grab active:cursor-grabbing')}
    >
      <div className="flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-full bg-slate-100 text-slate-400"><User className="size-3.5" /></span>
        <p className="flex-1 truncate text-sm font-medium text-slate-900">{lead.name}</p>
      </div>
      {lead.value_cents > 0 && <p className="mt-2 text-sm font-semibold text-slate-800 tabular-nums">{brl(lead.value_cents)}</p>}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {lead.source && (
          <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-medium', SOURCE_COLORS[lead.source.toLowerCase()] ?? 'bg-slate-100 text-slate-600')}>{lead.source}</span>
        )}
        {lead.interest && (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-1.5 py-0.5 text-[10px] text-slate-500"><Tag className="size-2.5" />{lead.interest}</span>
        )}
      </div>
      {lead.next_follow_up_at && (
        <p className={cn('mt-2 flex items-center gap-1 text-[11px]', overdue ? 'font-medium text-red-500' : 'text-slate-400')}>
          <CalendarClock className="size-3" /> Retomar {dateShort(lead.next_follow_up_at)} {time(lead.next_follow_up_at)}
        </p>
      )}
      {lead.patient && <p className="mt-1.5 text-[11px] font-medium text-emerald-600">✓ Já é paciente</p>}
    </div>
  )
}
