import { useQuery } from '@tanstack/react-query'
import { Eye } from 'lucide-react'
import { aiApi } from '@/api'
import { Card } from '@/components/ui'
import { cn } from '@/lib/cn'

const usd = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD' })

function Stat({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className="px-5 py-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className={cn('mt-1 text-2xl font-semibold tracking-tight whitespace-nowrap tabular-nums', accent ? 'text-brand-600' : 'text-slate-900')}>{value}</p>
    </div>
  )
}

/** "Tudo auditável": números da IA — o que fez, quanto aprovou, quanto custou. */
export function AiStatsHeader() {
  const { data: s } = useQuery({ queryKey: ['ai', 'stats'], queryFn: aiApi.stats, refetchInterval: 30_000 })
  return (
    <Card className="mb-6 overflow-hidden">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Eye className="size-4" />
        </span>
        <div>
          <p className="text-sm font-semibold">Tudo auditável</p>
          <p className="text-xs text-slate-500">Você vê o que a IA fez, por que decidiu assim, quanto demorou e quanto custou.</p>
        </div>
      </div>
      <div className="grid grid-cols-2 divide-slate-100 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
        <Stat label="Aguardando você" value={s?.pending ?? '—'} accent />
        <Stat label="Executadas" value={s?.executed ?? '—'} />
        <Stat label="Taxa de aprovação" value={s?.approval_rate !== null && s?.approval_rate !== undefined ? `${Math.round(s.approval_rate)}%` : '—'} />
        <Stat label="Custo total" value={s ? usd.format(s.cost_usd) : '—'} />
        <Stat label="Tokens" value={s ? s.tokens.toLocaleString('pt-BR') : '—'} />
      </div>
    </Card>
  )
}
