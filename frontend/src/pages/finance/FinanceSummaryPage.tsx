import { useQuery } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { aiApi, financeApi } from '@/api'
import { Button, Card, CardHeader, Kpi, Money, PageHeader, PageLoader } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { dateShort } from '@/lib/format'
import { BreakdownList } from './components/BreakdownList'
import { DailyChart } from './components/DailyChart'
import { ExplainCard } from './components/ExplainCard'
import { currentMonth } from './components/month'
import { MonthPicker } from './components/MonthPicker'

export default function FinanceSummaryPage() {
  const [month, setMonth] = useState(currentMonth)
  const [explanation, setExplanation] = useState<string | null>(null)
  const { data, isLoading } = useQuery({ queryKey: ['finance', 'summary', month], queryFn: () => financeApi.summary(month) })
  const explain = useAction(() => aiApi.explainFinance(month), { onSuccess: (r) => setExplanation(r.text) })

  return (
    <>
      <PageHeader
        title="Resumo financeiro"
        subtitle="Entradas, saídas e saldo da clínica"
        actions={
          <>
            <MonthPicker value={month} onChange={(m) => { setMonth(m); setExplanation(null) }} />
            <Button variant="soft" icon={<Sparkles className="size-4" />} loading={explain.isPending} onClick={() => explain.mutate()}>
              Explicar com IA
            </Button>
          </>
        }
      />
      {explanation && <ExplainCard text={explanation} onClose={() => setExplanation(null)} />}
      {isLoading || !data ? (
        <PageLoader />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="flex flex-col p-5 lg:row-span-2">
              <span className="text-xs font-medium text-slate-500">Saldo disponível</span>
              <div className="mt-3 font-display text-[clamp(1.75rem,3.2vw,2.75rem)] leading-none font-semibold tracking-tight text-ink">
                <Money cents={data.balance} negative={data.balance < 0} />
              </div>
              <div className="mt-auto border-t border-slate-100 pt-4">
                {data.last_movement ? (
                  <>
                    <p className="text-[11px] text-slate-400">Última movimentação · {dateShort(data.last_movement.paid_at)}</p>
                    <p className="mt-0.5 text-sm font-medium text-slate-700">
                      {data.last_movement.description}
                      {data.last_movement.patient && <span className="text-slate-400"> · {data.last_movement.patient}</span>}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">Nenhuma movimentação paga ainda</p>
                )}
              </div>
            </Card>
            <Kpi
              label="Entradas"
              value={<Money cents={data.income_paid} />}
              hint={<><span className="font-medium text-emerald-600">{data.income_progress}%</span> do previsto</>}
            />
            <Kpi
              label="Saídas"
              value={<Money cents={data.expense_paid} negative />}
              hint={<><span className="font-medium text-red-500">{data.expense_ratio}%</span> das entradas</>}
            />
            <Kpi label="Previsto no mês" value={<Money cents={data.income_forecast} />} hint="Entradas lançadas (pagas + pendentes)" />
            <Kpi label="Vencidos" value={<Money cents={data.overdue} className={data.overdue ? 'text-red-600' : ''} />} hint="Recebíveis pendentes com vencimento passado" />
          </div>
          <Card>
            <CardHeader
              title="Movimento diário"
              subtitle="Valores pagos por dia"
              action={
                <div className="flex gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-brand-500" />Entradas</span>
                  <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-slate-300" />Saídas</span>
                </div>
              }
            />
            <div className="px-3 pb-4">
              <DailyChart data={data.daily} />
            </div>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader title="Saídas por categoria" />
              <BreakdownList data={data.by_category} color="#94a3b8" empty="Sem saídas no mês" />
            </Card>
            <Card>
              <CardHeader title="Entradas por profissional" />
              <BreakdownList data={data.by_professional} empty="Sem entradas por profissional" />
            </Card>
          </div>
        </div>
      )}
    </>
  )
}
