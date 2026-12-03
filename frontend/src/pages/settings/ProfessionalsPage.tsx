import { Briefcase, Plus } from 'lucide-react'
import { useState } from 'react'
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, PageLoader, Table } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useProfessionals } from '@/hooks/useLookups'
import type { Professional } from '@/types'
import { ProfessionalModal } from './components/ProfessionalModal'

export default function ProfessionalsPage() {
  const { can } = useAuth()
  const writable = can('settings:manage')
  const { data = [], isLoading } = useProfessionals()
  const [modal, setModal] = useState<{ p: Professional | null } | null>(null)

  return (
    <>
      <PageHeader
        title="Profissionais"
        subtitle="Quem atende na clínica, cor na agenda e percentual de repasse."
        actions={writable && <Button icon={<Plus className="size-4" />} onClick={() => setModal({ p: null })}>Novo profissional</Button>}
      />
      <Card>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table<Professional>
            rows={data}
            rowKey={(p) => p.id}
            onRowClick={writable ? (p) => setModal({ p }) : undefined}
            empty={<EmptyState icon={<Briefcase className="size-5" />} title="Nenhum profissional" description="Cadastre quem atende para montar a agenda." />}
            columns={[
              {
                key: 'name',
                header: 'Profissional',
                render: (p) => (
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} color={p.color} />
                    <div>
                      <p className="font-medium text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.specialty}</p>
                    </div>
                  </div>
                ),
              },
              { key: 'council', header: 'Conselho', render: (p) => p.council || <span className="text-slate-300">—</span> },
              { key: 'payout', header: 'Repasse', align: 'right', render: (p) => `${p.payout_percent}%` },
              { key: 'status', header: 'Status', align: 'right', render: (p) => (p.active ? <Badge tone="green" dot>Ativo</Badge> : <Badge dot>Inativo</Badge>) },
            ]}
          />
        )}
      </Card>
      {modal && <ProfessionalModal professional={modal.p} onClose={() => setModal(null)} />}
    </>
  )
}
