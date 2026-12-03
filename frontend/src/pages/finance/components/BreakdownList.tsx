import { EmptyState } from '@/components/ui'
import { brl } from '@/lib/format'

export function BreakdownList({ data, color = '#0e8c77', empty }: { data: Record<string, number>; color?: string; empty: string }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1])
  const max = Math.max(1, ...rows.map((r) => r[1]))
  if (!rows.length) return <EmptyState title={empty} className="py-8" />
  return (
    <div className="space-y-3 px-5 pb-5">
      {rows.map(([label, cents]) => (
        <div key={label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="truncate text-slate-600">{label}</span>
            <span className="font-medium text-slate-900 tabular-nums">{brl(cents)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-100">
            <div className="h-1.5 rounded-full" style={{ width: `${(cents / max) * 100}%`, backgroundColor: color }} />
          </div>
        </div>
      ))}
    </div>
  )
}
