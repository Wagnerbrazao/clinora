import { ChevronLeft, ChevronRight } from 'lucide-react'
import { monthLabel } from '@/lib/format'

/** value = "YYYY-MM-01" */
export function MonthPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [y, m] = value.split('-').map(Number)
  const shift = (d: number) => {
    const dt = new Date(y, m - 1 + d, 1)
    onChange(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-01`)
  }
  return (
    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
      <button onClick={() => shift(-1)} className="p-2 text-slate-400 hover:text-slate-700" aria-label="Mês anterior">
        <ChevronLeft className="size-4" />
      </button>
      <span className="min-w-36 text-center text-sm font-medium">{monthLabel(value)}</span>
      <button onClick={() => shift(1)} className="p-2 text-slate-400 hover:text-slate-700" aria-label="Próximo mês">
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}
