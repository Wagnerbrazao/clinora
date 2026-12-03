import { useState } from 'react'
import { cn } from '@/lib/cn'
import { addDays, isoDay, weekdayMon0 } from '@/lib/format'

export function DateStrip({ value, onChange, days = 14, workingDays }: { value: string; onChange: (d: string) => void; days?: number; workingDays?: number[] }) {
  const [today] = useState(() => new Date())
  const open = workingDays?.length ? workingDays : [0, 1, 2, 3, 4, 5, 6]
  const list = Array.from({ length: days + 7 }, (_, i) => addDays(today, i)).filter((d) => open.includes(weekdayMon0(d))).slice(0, days)
  return (
    <div className="scrollbar-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
      {list.map((d) => {
        const iso = isoDay(d)
        const on = iso === value
        return (
          <button
            type="button"
            key={iso}
            onClick={() => onChange(iso)}
            className={cn(
              'flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2.5 transition-colors',
              on ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300',
            )}
          >
            <span className={cn('text-[10px] font-medium uppercase', on ? 'text-white/80' : 'text-slate-400')}>
              {d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}
            </span>
            <span className="text-lg font-semibold tabular-nums">{d.getDate()}</span>
            <span className={cn('text-[10px]', on ? 'text-white/80' : 'text-slate-400')}>
              {d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
            </span>
          </button>
        )
      })}
    </div>
  )
}
