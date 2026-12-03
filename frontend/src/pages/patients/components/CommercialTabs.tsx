import { Gift, Package, Receipt, Smile, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Card, EmptyState, Table } from '@/components/ui'
import { brl, date, dateTime } from '@/lib/format'
import { CHARGE_STATUS, PAYMENT_METHODS } from '@/lib/labels'
import type { Charge, Patient, PatientPackage, Quote, Survey } from '@/types'
import { QUOTE_STATUS } from '@/pages/quotes/quoteStatus'

export function FinanceTab({ items }: { items: Charge[] }) {
  if (!items.length) return <EmptyState icon={<Receipt className="size-5" />} title="Nenhuma cobrança" />
  const open = items.filter((c) => c.status === 'PENDING' || c.status === 'OVERDUE').reduce((s, c) => s + c.amount_cents, 0)
  return (
    <Card>
      <div className="border-b border-slate-100 px-5 py-3 text-sm text-slate-500">
        Em aberto: <span className="font-semibold text-slate-900">{brl(open)}</span>
      </div>
      <Table
        rows={items}
        rowKey={(c) => c.id}
        columns={[
          { key: 'desc', header: 'Descrição', render: (c) => c.description },
          { key: 'method', header: 'Forma', render: (c) => PAYMENT_METHODS[c.method] },
          { key: 'due', header: 'Vencimento', render: (c) => date(c.due_date) },
          { key: 'amount', header: 'Valor', align: 'right', render: (c) => <span className="tabular-nums">{brl(c.amount_cents)}</span> },
          { key: 'status', header: 'Status', render: (c) => <Badge tone={CHARGE_STATUS[c.status]}>{c.status_label}</Badge> },
        ]}
      />
    </Card>
  )
}

export function QuotesTab({ items }: { items: Quote[] }) {
  if (!items.length) return <EmptyState icon={<Receipt className="size-5" />} title="Nenhum orçamento" action={<Link to="/orcamentos" className="text-sm font-medium text-brand-600">Ir para Orçamentos →</Link>} />
  return (
    <div className="space-y-3">
      {items.map((q) => (
        <Card key={q.id} className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Orçamento #{q.id}</p>
            <Badge tone={QUOTE_STATUS[q.status].tone}>{QUOTE_STATUS[q.status].label}</Badge>
          </div>
          <ul className="mt-3 space-y-1 text-sm text-slate-600">
            {q.items.map((i, idx) => (
              <li key={i.id ?? idx} className="flex justify-between">
                <span>
                  {i.quantity}× {i.description}
                </span>
                <span className="tabular-nums">{brl(i.quantity * i.unit_cents)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-slate-100 pt-3 text-right text-sm">
            Total <span className="font-semibold">{brl(q.total_cents)}</span>
          </p>
        </Card>
      ))}
    </div>
  )
}

export function PackagesTab({ items }: { items: PatientPackage[] }) {
  if (!items.length) return <EmptyState icon={<Package className="size-5" />} title="Nenhum pacote" description="Pacotes são criados ao aprovar orçamentos com mais de uma sessão." />
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {items.map((p) => (
        <Card key={p.id} className="p-5">
          <p className="text-sm font-semibold">{p.name}</p>
          <p className="text-xs text-slate-400">
            {brl(p.price_cents)}
            {p.expires_at && ` · válido até ${date(p.expires_at)}`}
          </p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${(p.used_sessions / Math.max(p.total_sessions, 1)) * 100}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {p.used_sessions} de {p.total_sessions} sessões usadas · <span className="font-medium text-slate-700">{p.remaining} restantes</span>
          </p>
        </Card>
      ))}
    </div>
  )
}

export function NpsTab({ items }: { items: Survey[] }) {
  if (!items.length) return <EmptyState icon={<Smile className="size-5" />} title="Nenhuma pesquisa enviada" />
  return (
    <Card className="divide-y divide-slate-100">
      {items.map((s) => {
        const tone = s.score === null ? 'gray' : s.score >= 9 ? 'green' : s.score >= 7 ? 'amber' : 'red'
        return (
          <div key={s.id} className="flex items-start gap-4 px-5 py-4">
            <Badge tone={tone} className="text-sm">
              {s.score ?? '—'}
            </Badge>
            <div className="flex-1">
              <p className="text-sm text-slate-700">{s.comment || (s.answered_at ? 'Sem comentário' : 'Aguardando resposta')}</p>
              <p className="text-xs text-slate-400">
                {s.professional_name ?? ''} · {dateTime(s.answered_at ?? s.created_at)}
              </p>
            </div>
          </div>
        )
      })}
    </Card>
  )
}

export function ReferralsTab({ patient, referrals }: { patient: Patient; referrals: { id: number; name: string }[] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-5">
        <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Gift className="size-4" /> Indicado por
        </p>
        {patient.referred_by ? (
          <Link to={`/pacientes/${patient.referred_by}`} className="mt-2 block text-sm font-medium text-brand-600 hover:underline">
            {patient.referred_by_name}
          </Link>
        ) : (
          <p className="mt-2 text-sm text-slate-400">Ninguém</p>
        )}
      </Card>
      <Card className="p-5">
        <p className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Users className="size-4" /> Indicou {referrals.length} paciente{referrals.length === 1 ? '' : 's'}
        </p>
        <ul className="mt-2 space-y-1">
          {referrals.map((r) => (
            <li key={r.id}>
              <Link to={`/pacientes/${r.id}`} className="text-sm text-brand-600 hover:underline">
                {r.name}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
