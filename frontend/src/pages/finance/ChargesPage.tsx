import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { chargesApi } from '@/api'
import { Badge, Button, Card, EmptyState, Kpi, Money, PageHeader, PageLoader, Segmented, Table } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { brl, date } from '@/lib/format'
import { CHARGE_STATUS, PAYMENT_METHODS } from '@/lib/labels'
import type { Charge } from '@/types'
import { ChargeDetail } from './components/ChargeDetail'
import { ChargeModal } from './components/ChargeModal'

type Filter = '' | 'PENDING' | 'OVERDUE' | 'PAID' | 'CANCELED'

export default function ChargesPage() {
  const { can } = useAuth()
  const [status, setStatus] = useState<Filter>('')
  const [creating, setCreating] = useState(false)
  const [selected, setSelected] = useState<Charge | null>(null)
  const { data = [], isLoading } = useQuery({ queryKey: ['charges', status], queryFn: () => chargesApi.list({ status }) })
  const sum = (s: string) => data.filter((c) => c.status === s).reduce((a, c) => a + c.amount_cents, 0)

  return (
    <>
      <PageHeader
        title="Cobranças"
        subtitle="Pix, boleto e link de pagamento"
        actions={can('charges:write') && <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>Nova cobrança</Button>}
      />
      {!status && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <Kpi label="Aguardando" value={<Money cents={sum('PENDING')} />} />
          <Kpi label="Vencidas" value={<Money cents={sum('OVERDUE')} className={sum('OVERDUE') ? 'text-red-600' : ''} />} />
          <Kpi label="Recebidas" value={<Money cents={sum('PAID')} />} />
        </div>
      )}
      <Card>
        <div className="p-4">
          <Segmented
            value={status}
            onChange={setStatus}
            items={[
              { key: '', label: 'Todas' },
              { key: 'PENDING', label: 'Aguardando' },
              { key: 'OVERDUE', label: 'Vencidas' },
              { key: 'PAID', label: 'Pagas' },
              { key: 'CANCELED', label: 'Canceladas' },
            ]}
          />
        </div>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table
            rows={data}
            rowKey={(c) => c.id}
            onRowClick={setSelected}
            empty={<EmptyState title="Nenhuma cobrança" description="Crie uma cobrança Pix ou boleto para um paciente." />}
            columns={[
              { key: 'p', header: 'Paciente', render: (c) => <div><p className="font-medium text-slate-900">{c.patient_name}</p><p className="text-xs text-slate-400">{c.description}</p></div> },
              { key: 'm', header: 'Forma', render: (c) => PAYMENT_METHODS[c.method] },
              { key: 'd', header: 'Vencimento', render: (c) => date(c.due_date) },
              { key: 's', header: 'Status', render: (c) => <Badge tone={CHARGE_STATUS[c.status]} dot>{c.status_label}</Badge> },
              { key: 'v', header: 'Valor', align: 'right', render: (c) => <span className="font-semibold tabular-nums">{brl(c.amount_cents)}</span> },
            ]}
          />
        )}
      </Card>
      <ChargeModal open={creating} onClose={() => setCreating(false)} onCreated={setSelected} />
      <ChargeDetail charge={selected} onClose={() => setSelected(null)} onChange={setSelected} />
    </>
  )
}
