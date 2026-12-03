import { useQuery } from '@tanstack/react-query'
import { FileSignature, Plus } from 'lucide-react'
import { useState } from 'react'
import { quotesApi } from '@/api'
import { Button, Card, EmptyState, Kpi, Money, PageHeader, PageLoader, Segmented } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import type { Quote } from '@/types'
import { QuoteCard } from './components/QuoteCard'
import { QuoteFormModal } from './components/QuoteFormModal'

type Filter = 'ALL' | Quote['status']

export default function QuotesPage() {
  const { can } = useAuth()
  const [filter, setFilter] = useState<Filter>('ALL')
  const [creating, setCreating] = useState(false)
  const { data = [], isLoading } = useQuery({ queryKey: ['quotes'], queryFn: () => quotesApi.list() })
  const rows = filter === 'ALL' ? data : data.filter((q) => q.status === filter)
  const sum = (s: Quote['status'][]) => data.filter((q) => s.includes(q.status)).reduce((t, q) => t + q.total_cents, 0)
  const decided = data.filter((q) => q.status === 'APPROVED' || q.status === 'REJECTED')
  const rate = decided.length ? Math.round((data.filter((q) => q.status === 'APPROVED').length * 100) / decided.length) : null

  return (
    <>
      <PageHeader
        title="Orçamentos"
        subtitle="Planos de tratamento — aprovados viram pacotes de sessões"
        actions={
          can('quotes:write') && (
            <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
              Novo orçamento
            </Button>
          )
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Kpi label="Em negociação" value={<Money cents={sum(['DRAFT', 'SENT'])} />} hint={`${data.filter((q) => q.status === 'DRAFT' || q.status === 'SENT').length} orçamentos`} />
        <Kpi label="Aprovados" value={<Money cents={sum(['APPROVED'])} />} />
        <Kpi label="Taxa de aprovação" value={rate === null ? '—' : `${rate}%`} hint="dos orçamentos decididos" />
      </div>
      <Segmented
        className="mb-4"
        value={filter}
        onChange={setFilter}
        items={[
          { key: 'ALL', label: 'Todos' },
          { key: 'DRAFT', label: 'Rascunhos' },
          { key: 'SENT', label: 'Enviados' },
          { key: 'APPROVED', label: 'Aprovados' },
          { key: 'REJECTED', label: 'Recusados' },
        ]}
      />
      {isLoading ? (
        <PageLoader />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={<FileSignature className="size-5" />} title="Nenhum orçamento" description="Monte um plano de tratamento com os serviços da clínica." />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((q) => (
            <QuoteCard key={q.id} quote={q} canWrite={can('quotes:write')} />
          ))}
        </div>
      )}
      {creating && <QuoteFormModal onClose={() => setCreating(false)} />}
    </>
  )
}
