import { Plus, Tag } from 'lucide-react'
import { useState } from 'react'
import { Badge, Button, Card, EmptyState, PageHeader, PageLoader, Table } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useServices } from '@/hooks/useLookups'
import { brl } from '@/lib/format'
import type { Service } from '@/types'
import { ServiceModal } from './components/ServiceModal'

export default function ServicesPage() {
  const { can } = useAuth()
  const writable = can('settings:manage')
  const { data = [], isLoading } = useServices()
  const [modal, setModal] = useState<{ s: Service | null } | null>(null)

  return (
    <>
      <PageHeader
        title="Serviços"
        subtitle="Consultas e procedimentos com duração, preço e retorno sugerido."
        actions={writable && <Button icon={<Plus className="size-4" />} onClick={() => setModal({ s: null })}>Novo serviço</Button>}
      />
      <Card>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table<Service>
            rows={data}
            rowKey={(s) => s.id}
            onRowClick={writable ? (s) => setModal({ s }) : undefined}
            empty={<EmptyState icon={<Tag className="size-5" />} title="Nenhum serviço" description="Cadastre os serviços para agendar e orçar." />}
            columns={[
              { key: 'name', header: 'Serviço', render: (s) => <span className="font-medium text-slate-900">{s.name}</span> },
              { key: 'duration', header: 'Duração', render: (s) => `${s.duration_min} min` },
              { key: 'return', header: 'Retorno', render: (s) => (s.return_in_days ? `${s.return_in_days} dias` : <span className="text-slate-300">—</span>) },
              { key: 'price', header: 'Preço', align: 'right', render: (s) => <span className="font-medium tabular-nums">{brl(s.price_cents)}</span> },
              { key: 'status', header: 'Status', align: 'right', render: (s) => (s.active ? <Badge tone="green" dot>Ativo</Badge> : <Badge dot>Inativo</Badge>) },
            ]}
          />
        )}
      </Card>
      {modal && <ServiceModal service={modal.s} onClose={() => setModal(null)} />}
    </>
  )
}
