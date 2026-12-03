import { Avatar, Card, CardHeader, EmptyState } from '@/components/ui'
import type { Dashboard } from '@/types'

export function ByProfessional({ rows }: { rows: Dashboard['by_professional'] }) {
  return (
    <Card>
      <CardHeader title="Por profissional" subtitle="Hoje" />
      {rows.length === 0 ? (
        <EmptyState title="Sem atendimentos hoje" className="py-8" />
      ) : (
        <div className="space-y-4 px-5 pb-5">
          {rows.map((r) => {
            const pct = r.total ? Math.round((r.done * 100) / r.total) : 0
            return (
              <div key={r.professional__name} className="flex items-center gap-3">
                <Avatar name={r.professional__name} color={r.professional__color} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-medium">{r.professional__name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {r.done}/{r.total}
                      {r.waiting > 0 && <span className="ml-1.5 text-amber-600">· {r.waiting} aguardando</span>}
                    </p>
                  </div>
                  <p className="text-xs text-slate-400">{r.professional__specialty}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: r.professional__color }} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}
