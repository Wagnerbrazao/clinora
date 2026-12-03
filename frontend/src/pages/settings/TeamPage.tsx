import { useQuery } from '@tanstack/react-query'
import { Plus, Users } from 'lucide-react'
import { useState } from 'react'
import { teamApi } from '@/api'
import { Avatar, Badge, Button, Card, EmptyState, PageHeader, PageLoader, Table } from '@/components/ui'
import { date } from '@/lib/format'
import { ROLES } from '@/lib/labels'
import type { Member, Role } from '@/types'
import { MemberModal } from './components/MemberModal'

const ROLE_TONE: Record<Role, 'blue' | 'green' | 'violet' | 'amber'> = { ADMIN: 'blue', RECEPTION: 'green', PROFESSIONAL: 'violet', FINANCE: 'amber' }

export default function TeamPage() {
  const { data = [], isLoading } = useQuery({ queryKey: ['team'], queryFn: teamApi.list })
  const [modal, setModal] = useState<{ member: Member | null } | null>(null)

  return (
    <>
      <PageHeader
        title="Equipe"
        subtitle="Cargos definem o padrão de acesso; ajuste permissões por pessoa quando precisar."
        actions={<Button icon={<Plus className="size-4" />} onClick={() => setModal({ member: null })}>Novo membro</Button>}
      />
      <Card>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table<Member>
            rows={data}
            rowKey={(m) => m.id}
            onRowClick={(m) => setModal({ member: m })}
            empty={<EmptyState icon={<Users className="size-5" />} title="Nenhum membro" />}
            columns={[
              {
                key: 'name',
                header: 'Nome',
                render: (m) => (
                  <div className="flex items-center gap-3">
                    <Avatar name={m.name} />
                    <div>
                      <p className="font-medium text-slate-900">{m.name}</p>
                      <p className="text-xs text-slate-400">{m.email}</p>
                    </div>
                  </div>
                ),
              },
              { key: 'role', header: 'Cargo', render: (m) => <Badge tone={ROLE_TONE[m.role]}>{ROLES[m.role]}</Badge> },
              {
                key: 'perms',
                header: 'Permissões',
                render: (m) => {
                  const g = m.permission_overrides?.grant?.length ?? 0
                  const d = m.permission_overrides?.deny?.length ?? 0
                  return (
                    <span className="text-sm">
                      {m.permissions.length}
                      {(g > 0 || d > 0) && <span className="ml-2 text-xs text-slate-400">({g > 0 ? `+${g}` : ''}{g > 0 && d > 0 ? ' / ' : ''}{d > 0 ? `−${d}` : ''} ajustes)</span>}
                    </span>
                  )
                },
              },
              { key: 'status', header: 'Status', render: (m) => (m.is_active ? <Badge tone="green" dot>Ativo</Badge> : <Badge dot>Inativo</Badge>) },
              { key: 'since', header: 'Desde', align: 'right', render: (m) => <span className="text-xs text-slate-500">{date(m.date_joined)}</span> },
            ]}
          />
        )}
      </Card>
      {modal && <MemberModal member={modal.member} onClose={() => setModal(null)} />}
    </>
  )
}
