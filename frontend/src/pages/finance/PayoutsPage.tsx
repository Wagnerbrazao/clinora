import { useQuery } from '@tanstack/react-query'
import { Check, HandCoins } from 'lucide-react'
import { useState } from 'react'
import { payoutsApi } from '@/api'
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, Input, PageHeader, PageLoader, Table } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { brl, date, isoDay } from '@/lib/format'

function monthStart() {
  const d = new Date()
  return isoDay(new Date(d.getFullYear(), d.getMonth(), 1))
}

export default function PayoutsPage() {
  const [from, setFrom] = useState(monthStart)
  const [to, setTo] = useState(() => isoDay())
  const valid = Boolean(from && to && from <= to)
  const preview = useQuery({ queryKey: ['payouts', 'preview', from, to], queryFn: () => payoutsApi.preview(from, to), enabled: valid })
  const list = useQuery({ queryKey: ['payouts', 'list'], queryFn: payoutsApi.list })
  const inv = [['payouts'], ['transactions'], ['finance']]
  const generate = useAction((professional: number) => payoutsApi.create(professional, from, to), { success: 'Repasse gerado', invalidate: inv })
  const pay = useAction(payoutsApi.pay, { success: 'Repasse marcado como pago', invalidate: inv })

  return (
    <>
      <PageHeader title="Repasses" subtitle="Percentual dos profissionais sobre consultas concluídas" />
      <Card className="mb-6">
        <CardHeader
          title="Prévia do período"
          subtitle="Consultas concluídas × % de repasse de cada profissional"
          action={
            <div className="flex gap-2">
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="De" />
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="Até" />
            </div>
          }
        />
        {preview.isLoading ? (
          <PageLoader />
        ) : (
          <Table
            rows={preview.data ?? []}
            rowKey={(r) => r.professional}
            empty={<EmptyState title="Nenhum profissional" />}
            columns={[
              { key: 'n', header: 'Profissional', render: (r) => <span className="flex items-center gap-2.5 font-medium text-slate-900"><Avatar name={r.name} />{r.name}</span> },
              { key: 'a', header: 'Consultas', align: 'center', render: (r) => r.appointments },
              { key: 'g', header: 'Bruto', align: 'right', render: (r) => brl(r.gross_cents) },
              { key: 'p', header: '%', align: 'center', render: (r) => `${r.percent}%` },
              { key: 'v', header: 'A repassar', align: 'right', render: (r) => <span className="font-semibold tabular-nums">{brl(r.amount_cents)}</span> },
              {
                key: 'x',
                header: '',
                align: 'right',
                render: (r) => (
                  <Button size="sm" variant="soft" icon={<HandCoins className="size-3.5" />} disabled={r.amount_cents <= 0} loading={generate.isPending && generate.variables === r.professional} onClick={() => generate.mutate(r.professional)}>
                    Gerar repasse
                  </Button>
                ),
              },
            ]}
          />
        )}
      </Card>
      <Card>
        <CardHeader title="Repasses gerados" />
        {list.isLoading ? (
          <PageLoader />
        ) : (
          <Table
            rows={list.data ?? []}
            rowKey={(p) => p.id}
            empty={<EmptyState title="Nenhum repasse gerado ainda" />}
            columns={[
              { key: 'n', header: 'Profissional', render: (p) => <span className="font-medium text-slate-900">{p.professional_name}</span> },
              { key: 'per', header: 'Período', render: (p) => `${date(p.period_start)} – ${date(p.period_end)}` },
              { key: 'g', header: 'Bruto', align: 'right', render: (p) => brl(p.gross_cents) },
              { key: 'v', header: 'Valor', align: 'right', render: (p) => <span className="font-semibold tabular-nums">{brl(p.amount_cents)} <span className="text-xs font-normal text-slate-400">({p.percent}%)</span></span> },
              { key: 's', header: 'Status', render: (p) => (p.status === 'PAID' ? <Badge tone="green" dot>Pago {date(p.paid_at)}</Badge> : <Badge tone="amber" dot>Pendente</Badge>) },
              {
                key: 'x',
                header: '',
                align: 'right',
                render: (p) =>
                  p.status === 'PENDING' && (
                    <Button size="sm" variant="secondary" icon={<Check className="size-3.5" />} loading={pay.isPending && pay.variables === p.id} onClick={() => pay.mutate(p.id)}>
                      Marcar pago
                    </Button>
                  ),
              },
            ]}
          />
        )}
      </Card>
    </>
  )
}
