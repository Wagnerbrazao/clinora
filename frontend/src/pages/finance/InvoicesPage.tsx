import { useQuery } from '@tanstack/react-query'
import { FileText } from 'lucide-react'
import { invoicesApi } from '@/api'
import { Badge, Card, EmptyState, PageHeader, PageLoader, Table } from '@/components/ui'
import { brl, dateTime } from '@/lib/format'
import type { Invoice } from '@/types'

const STATUS: Record<Invoice['status'], { label: string; tone: 'green' | 'amber' | 'red' | 'gray' }> = {
  ISSUED: { label: 'Emitida', tone: 'green' },
  PENDING: { label: 'Processando', tone: 'amber' },
  ERROR: { label: 'Erro', tone: 'red' },
  CANCELED: { label: 'Cancelada', tone: 'gray' },
}

export default function InvoicesPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['invoices'], queryFn: invoicesApi.list })
  return (
    <>
      <PageHeader title="Notas fiscais" subtitle="NFS-e emitidas a partir dos lançamentos pagos (Lançamentos → Emitir NF)" />
      <Card>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table
            rows={data}
            rowKey={(i) => i.id}
            empty={<EmptyState icon={<FileText className="size-5" />} title="Nenhuma nota emitida" description="Emita notas a partir de lançamentos de entrada já pagos." />}
            columns={[
              { key: 'n', header: 'Número', render: (i) => <span className="font-mono text-xs font-medium text-slate-900">{i.number || '—'}</span> },
              { key: 'p', header: 'Tomador', render: (i) => i.patient_name ?? '—' },
              { key: 'd', header: 'Descrição', render: (i) => <span className="text-slate-600">{i.description}</span> },
              { key: 'e', header: 'Emissão', render: (i) => dateTime(i.issued_at) },
              { key: 'pr', header: 'Provedor', render: (i) => <span className="text-xs text-slate-500">{i.provider}</span> },
              { key: 's', header: 'Status', render: (i) => <span title={i.error || undefined}><Badge tone={STATUS[i.status].tone} dot>{STATUS[i.status].label}</Badge></span> },
              { key: 'v', header: 'Valor', align: 'right', render: (i) => <span className="font-semibold tabular-nums">{brl(i.amount_cents)}</span> },
            ]}
          />
        )}
      </Card>
    </>
  )
}
