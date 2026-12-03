import { useQuery } from '@tanstack/react-query'
import { cashApi } from '@/api'
import { Badge, Card, CardHeader, EmptyState, Kpi, Money, PageHeader, PageLoader, Table } from '@/components/ui'
import { cn } from '@/lib/cn'
import { brl, dateTime, time } from '@/lib/format'
import { PAYMENT_METHODS } from '@/lib/labels'
import type { PaymentMethod } from '@/types'
import { CashReceiveForm } from './components/CashReceiveForm'
import { CloseCashCard } from './components/CloseCashCard'
import { OpenCashCard } from './components/OpenCashCard'

export default function CashPage() {
  const { data, isLoading } = useQuery({ queryKey: ['cash'], queryFn: cashApi.current })
  if (isLoading) return <PageLoader />

  return (
    <>
      <PageHeader
        title="Caixa"
        subtitle={data ? `Aberto por ${data.session.opened_by_name} em ${dateTime(data.session.created_at)}` : 'Recebimentos da recepção'}
        actions={data && <Badge tone="green" dot>Caixa aberto</Badge>}
      />
      {!data ? (
        <OpenCashCard />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Kpi label="Abertura" value={<Money cents={data.session.opening_cents} />} />
              <Kpi label="Esperado em dinheiro" value={<Money cents={data.expected_cash} />} hint="Abertura + dinheiro recebido" />
              <Kpi label="Movimentado" value={<Money cents={Object.values(data.by_method).reduce((s, v) => s + v, 0)} />} hint={`${data.transactions.length} lançamento(s)`} />
            </div>
            <Card>
              <CardHeader title="Por forma de pagamento" />
              <div className="grid gap-3 px-5 pb-5 sm:grid-cols-4">
                {Object.entries(data.by_method).length === 0 && <p className="text-sm text-slate-400">Nada recebido ainda.</p>}
                {Object.entries(data.by_method).map(([m, v]) => (
                  <div key={m} className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">{PAYMENT_METHODS[m as PaymentMethod] ?? m}</p>
                    <p className="mt-1 font-semibold tabular-nums">{brl(v)}</p>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHeader title="Movimentações do caixa" />
              <Table
                rows={data.transactions}
                rowKey={(t) => t.id}
                empty={<EmptyState title="Nenhuma movimentação" />}
                columns={[
                  { key: 't', header: 'Hora', render: (t) => time(t.paid_at ?? t.created_at) },
                  { key: 'd', header: 'Descrição', render: (t) => <span className="font-medium text-slate-900">{t.description}{t.patient_name && <span className="font-normal text-slate-400"> · {t.patient_name}</span>}</span> },
                  { key: 'm', header: 'Forma', render: (t) => (t.method ? PAYMENT_METHODS[t.method] : '—') },
                  {
                    key: 'v',
                    header: 'Valor',
                    align: 'right',
                    render: (t) => <span className={cn('font-semibold tabular-nums', t.type === 'EXPENSE' && 'text-red-500')}>{t.type === 'EXPENSE' ? '−' : ''}{brl(t.amount_cents)}</span>,
                  },
                ]}
              />
            </Card>
          </div>
          <div className="space-y-6">
            <CashReceiveForm />
            <CloseCashCard key={data.expected_cash} expected={data.expected_cash} />
          </div>
        </div>
      )}
    </>
  )
}
