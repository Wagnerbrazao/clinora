import { useQuery } from '@tanstack/react-query'
import { Bot, Cog, ShieldCheck, User } from 'lucide-react'
import { useState } from 'react'
import { auditApi } from '@/api'
import { Badge, Card, EmptyState, PageHeader, PageLoader, Segmented, Select, Table } from '@/components/ui'
import { brl, dateTime } from '@/lib/format'
import type { AuditLog } from '@/types'

type ActorFilter = '' | 'USER' | 'AI' | 'SYSTEM'

const ACTOR = {
  USER: { label: 'Usuário', tone: 'gray' as const, icon: <User className="size-3" /> },
  AI: { label: 'IA', tone: 'blue' as const, icon: <Bot className="size-3" /> },
  SYSTEM: { label: 'Sistema', tone: 'violet' as const, icon: <Cog className="size-3" /> },
}

const ACTIONS: Record<string, string> = {
  view: 'Visualizou', create: 'Criou', update: 'Alterou', delete: 'Excluiu', sign: 'Assinou', transcribe: 'Transcreveu',
  propose: 'Sugeriu', execute: 'Executou', reject: 'Recusou', approve: 'Aprovou', reschedule: 'Remarcou', send: 'Enviou',
  cancel: 'Cancelou', paid: 'Baixou pagamento', pay: 'Pagou', receive: 'Recebeu no caixa', open: 'Abriu', close: 'Fechou',
  convert: 'Converteu', move: 'Moveu', issue: 'Emitiu', signup: 'Cadastrou', set_pin: 'Definiu PIN',
}

const ENTITIES: Record<string, string> = {
  Patient: 'Paciente', MedicalRecord: 'Prontuário', Appointment: 'Consulta', AiAction: 'Sugestão da IA', Charge: 'Cobrança',
  Transaction: 'Lançamento', CashSession: 'Caixa', Payout: 'Repasse', Invoice: 'Nota fiscal', Lead: 'Lead', Quote: 'Orçamento',
  Campaign: 'Campanha', User: 'Membro da equipe', Clinic: 'Clínica',
}

const FIELD_LABELS: Record<string, string> = { method: 'forma', value: 'valor', status: 'status', from: 'de', to: 'para', stage: 'etapa', reason: 'motivo' }

/** Resumo legível dos dados do evento (o JSON completo fica no título, ao passar o mouse). */
function summary(data: unknown): string {
  if (!data || typeof data !== 'object') return ''
  const d = data as Record<string, unknown>
  if (typeof d.title === 'string') return d.title
  return Object.entries(d)
    .filter(([, v]) => v !== null && v !== '' && typeof v !== 'object')
    .slice(0, 3)
    .map(([k, v]) => `${FIELD_LABELS[k] ?? k}: ${k === 'value' && typeof v === 'number' ? brl(v) : String(v)}`)
    .join(' · ')
}

export default function AuditPage() {
  const [actor, setActor] = useState<ActorFilter>('')
  const [entity, setEntity] = useState('')
  const ent = entity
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
        <Select
          aria-label="Tipo de registro"
          placeholder="Todos os registros"
          value={entity}
          onChange={(e) => setEntity(e.target.value)}
          options={Object.entries(ENTITIES).map(([value, label]) => ({ value, label }))}
          wrapperClassName="w-60"
        />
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
                    {r.user_name && <span className="text-sm text-slate-700">{r.user_name}</span>}
                  </div>
                ),
              },
              { key: 'action', header: 'Ação', render: (r) => <span className="font-medium text-ink">{ACTIONS[r.action] ?? r.action}</span> },
              { key: 'entity', header: 'Registro', render: (r) => <span>{ENTITIES[r.entity] ?? r.entity}{r.entity_id && <span className="text-slate-400"> nº {r.entity_id}</span>}</span> },
              { key: 'data', header: 'Detalhes', render: (r) => <span className="block max-w-sm truncate text-xs text-slate-500" title={JSON.stringify(r.data)}>{summary(r.data)}</span> },
            ]}
          />
        )}
      </Card>
    </>
  )
}
