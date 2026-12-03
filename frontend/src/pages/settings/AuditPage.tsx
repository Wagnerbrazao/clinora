import { useQuery } from '@tanstack/react-query'
import { Bot, Cog, Search, ShieldCheck, User } from 'lucide-react'
import { useState } from 'react'
import { auditApi } from '@/api'
import { Badge, Card, EmptyState, Input, PageHeader, PageLoader, Segmented, Table } from '@/components/ui'
import { useDebounce } from '@/hooks/useDebounce'
import { dateTime } from '@/lib/format'
import type { AuditLog } from '@/types'

type ActorFilter = '' | 'USER' | 'AI' | 'SYSTEM'

const ACTOR = {
  USER: { label: 'Usuário', tone: 'gray' as const, icon: <User className="size-3" /> },
  AI: { label: 'IA', tone: 'blue' as const, icon: <Bot className="size-3" /> },
  SYSTEM: { label: 'Sistema', tone: 'violet' as const, icon: <Cog className="size-3" /> },
}

function compact(data: unknown): string {
  if (data === null || data === undefined) return ''
  const s = JSON.stringify(data)
  return s.length > 140 ? `${s.slice(0, 140)}…` : s
}

export default function AuditPage() {
  const [actor, setActor] = useState<ActorFilter>('')
  const [entity, setEntity] = useState('')
  const ent = useDebounce(entity.trim(), 300)
  const { data = [], isLoading } = useQuery({
    queryKey: ['audit', actor, ent],
    queryFn: () => auditApi.list({ actor: actor || undefined, entity: ent || undefined }),
  })

  return (
    <>
      <PageHeader title="Auditoria" subtitle="Trilha LGPD: quem fez o quê e quando — pessoas, IA e sistema." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<ActorFilter>
          value={actor}
          onChange={setActor}
          items={[{ key: '', label: 'Todos' }, { key: 'USER', label: 'Usuários' }, { key: 'AI', label: 'IA' }, { key: 'SYSTEM', label: 'Sistema' }]}
        />
        <Input placeholder="Entidade (ex.: Patient, Appointment)" value={entity} onChange={(e) => setEntity(e.target.value)} leading={<Search className="size-4" />} wrapperClassName="w-72" />
      </div>
      <Card>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table<AuditLog>
            rows={data}
            rowKey={(r) => r.id}
            empty={<EmptyState icon={<ShieldCheck className="size-5" />} title="Nenhum registro" description="Ajuste os filtros para ver outros eventos." />}
            columns={[
              { key: 'when', header: 'Quando', className: 'whitespace-nowrap text-xs text-slate-500', render: (r) => dateTime(r.created_at) },
              {
                key: 'who',
                header: 'Quem',
                render: (r) => (
                  <div className="flex items-center gap-2">
                    <Badge tone={ACTOR[r.actor].tone}>
                      {ACTOR[r.actor].icon}
                      {ACTOR[r.actor].label}
                    </Badge>
                    {r.user_name && <span className="text-sm">{r.user_name}</span>}
                  </div>
                ),
              },
              { key: 'action', header: 'Ação', render: (r) => <code className="text-xs font-medium text-slate-800">{r.action}</code> },
              { key: 'entity', header: 'Entidade', render: (r) => <span className="text-sm">{r.entity}{r.entity_id && <span className="text-slate-400"> #{r.entity_id}</span>}</span> },
              { key: 'data', header: 'Dados', render: (r) => <code className="block max-w-md truncate text-[11px] text-slate-500" title={JSON.stringify(r.data)}>{compact(r.data)}</code> },
            ]}
          />
        )}
      </Card>
    </>
  )
}
