import { useQuery } from '@tanstack/react-query'
import { ArrowDownLeft, ArrowUpRight, Ban, Check, FileText, Plus } from 'lucide-react'
import { useState } from 'react'
import { transactionsApi } from '@/api'
import { Badge, Button, Card, EmptyState, PageHeader, PageLoader, Table, type Column } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/cn'
import { brl, date } from '@/lib/format'
import { PAYMENT_METHODS } from '@/lib/labels'
import type { Transaction } from '@/types'
import { PayModal } from './components/PayModal'
import { TransactionFilters, type TxFilters } from './components/TransactionFilters'
import { TransactionModal } from './components/TransactionModal'

const STATUS = { PENDING: { label: 'Pendente', tone: 'amber' }, PAID: { label: 'Pago', tone: 'green' }, CANCELED: { label: 'Cancelado', tone: 'gray' } } as const

export default function TransactionsPage() {
  const { can } = useAuth()
  const [filters, setFilters] = useState<TxFilters>({ type: '', status: '', from: '', to: '', search: '' })
  const search = useDebounce(filters.search, 300)
  const [creating, setCreating] = useState(false)
  const [paying, setPaying] = useState<Transaction | null>(null)
  const params = { type: filters.type, status: filters.status, due_date__gte: filters.from, due_date__lte: filters.to, search }
  const { data = [], isLoading } = useQuery({ queryKey: ['transactions', params], queryFn: () => transactionsApi.list(params) })

  const cancel = useAction(transactionsApi.cancel, { success: 'Lançamento cancelado', invalidate: [['transactions'], ['finance']] })
  const invoice = useAction(transactionsApi.invoice, {
    success: (inv) => (inv.status === 'ISSUED' ? `NF ${inv.number} emitida` : `Nota fiscal: ${inv.status}`),
    invalidate: [['transactions'], ['invoices']],
  })

  const income = data.filter((t) => t.type === 'INCOME' && t.status !== 'CANCELED').reduce((s, t) => s + t.amount_cents, 0)
  const expense = data.filter((t) => t.type === 'EXPENSE' && t.status !== 'CANCELED').reduce((s, t) => s + t.amount_cents, 0)

  const columns: Column<Transaction>[] = [
    {
      key: 'desc',
      header: 'Descrição',
      render: (t) => (
        <div className="flex items-center gap-3">
          <span className={cn('flex size-8 items-center justify-center rounded-lg', t.type === 'INCOME' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500')}>
            {t.type === 'INCOME' ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
          </span>
          <div className="min-w-0">
            <p className="truncate font-medium text-slate-900">{t.description}</p>
            <p className="truncate text-xs text-slate-400">{[t.category, t.patient_name, t.professional_name].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
      ),
    },
    { key: 'due', header: 'Vencimento', render: (t) => date(t.due_date) },
    { key: 'method', header: 'Forma', render: (t) => (t.method ? PAYMENT_METHODS[t.method] : '—') },
    {
      key: 'status',
      header: 'Status',
      render: (t) => (
        <div className="flex items-center gap-1.5">
          <Badge tone={STATUS[t.status].tone}>{STATUS[t.status].label}</Badge>
          {t.invoice_number && <Badge tone="blue">NF {t.invoice_number}</Badge>}
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Valor',
      align: 'right',
      render: (t) => <span className={cn('font-semibold tabular-nums', t.type === 'INCOME' ? 'text-slate-900' : 'text-red-500')}>{t.type === 'EXPENSE' ? '−' : ''}{brl(t.amount_cents)}</span>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (t) => (
        <div className="flex justify-end gap-1">
          {can('finance:write') && t.status === 'PENDING' && (
            <Button size="sm" variant="soft" icon={<Check className="size-3.5" />} onClick={() => setPaying(t)}>Pagar</Button>
          )}
          {can('invoices:write') && t.type === 'INCOME' && t.status === 'PAID' && !t.invoice_number && (
            <Button size="sm" variant="secondary" icon={<FileText className="size-3.5" />} loading={invoice.isPending && invoice.variables === t.id} onClick={() => invoice.mutate(t.id)}>
              Emitir NF
            </Button>
          )}
          {can('finance:write') && t.status !== 'CANCELED' && (
            <Button size="sm" variant="ghost" title="Cancelar" icon={<Ban className="size-3.5" />} onClick={() => confirm('Cancelar este lançamento?') && cancel.mutate(t.id)} />
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Lançamentos"
        subtitle="Contas a receber e a pagar"
        actions={can('finance:write') && <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>Novo lançamento</Button>}
      />
      <Card>
        <TransactionFilters value={filters} onChange={setFilters} />
        <div className="flex flex-wrap gap-x-6 gap-y-1 border-y border-slate-100 bg-slate-50/50 px-5 py-3 text-sm">
          <span className="text-slate-500">Entradas <b className="ml-1 text-slate-900 tabular-nums">{brl(income)}</b></span>
          <span className="text-slate-500">Saídas <b className="ml-1 text-red-500 tabular-nums">{brl(expense)}</b></span>
          <span className="text-slate-500">Resultado <b className="ml-1 text-slate-900 tabular-nums">{brl(income - expense)}</b></span>
        </div>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table columns={columns} rows={data} rowKey={(t) => t.id} empty={<EmptyState title="Nenhum lançamento encontrado" description="Ajuste os filtros ou crie um novo lançamento." />} />
        )}
      </Card>
      <TransactionModal open={creating} onClose={() => setCreating(false)} />
      <PayModal key={paying?.id ?? 0} tx={paying} onClose={() => setPaying(null)} />
    </>
  )
}
