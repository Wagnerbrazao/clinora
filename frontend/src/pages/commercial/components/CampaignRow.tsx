import { useQuery } from '@tanstack/react-query'
import { Send, Trash2, Users } from 'lucide-react'
import { campaignsApi } from '@/api'
import { Badge, Button, Card } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { dateTime } from '@/lib/format'
import type { Campaign } from '@/types'

function audienceText(a: Campaign['audience']): string {
  const parts: string[] = []
  if (a.tags?.length) parts.push(`tags: ${a.tags.join(', ')}`)
  if (a.source) parts.push(`origem: ${a.source}`)
  if (a.inactive_days) parts.push(`sem consulta há ${a.inactive_days} dias`)
  return parts.length ? parts.join(' · ') : 'Todos os pacientes com telefone'
}

export function CampaignRow({ campaign: c }: { campaign: Campaign }) {
  const { can } = useAuth()
  const draft = c.status === 'DRAFT'
  const audience = useQuery({ queryKey: ['campaigns', c.id, 'audience'], queryFn: () => campaignsApi.audience(c.id), enabled: draft })
  const send = useAction(() => campaignsApi.send(c.id), { success: (r) => `Campanha enviada para ${r.sent_count} paciente(s)`, invalidate: [['campaigns'], ['conversations']] })
  const remove = useAction(() => campaignsApi.remove(c.id), { success: 'Campanha excluída', invalidate: [['campaigns']] })

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900">{c.name}</h3>
            {draft ? <Badge tone="gray">Rascunho</Badge> : <Badge tone="green" dot>Enviada</Badge>}
          </div>
          <p className="mt-0.5 text-xs text-slate-400">{audienceText(c.audience)}</p>
        </div>
        <div className="flex items-center gap-2">
          {draft && can('commercial:write') && (
            <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => confirm('Excluir campanha?') && remove.mutate()} />
          )}
          {draft && can('campaigns:send') && (
            <Button
              size="sm"
              icon={<Send className="size-3.5" />}
              loading={send.isPending}
              disabled={!audience.data?.count}
              onClick={() => confirm(`Enviar para ${audience.data?.count ?? 0} paciente(s) agora?`) && send.mutate()}
            >
              Enviar
            </Button>
          )}
        </div>
      </div>
      <p className="mt-3 rounded-xl bg-emerald-50/50 p-3 text-sm whitespace-pre-line text-slate-700">{c.message}</p>
      <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
        <Users className="size-3.5" />
        {draft ? (
          audience.data ? (
            <span>
              <b className="text-slate-800">{audience.data.count}</b> paciente(s) no público
              {audience.data.sample.length > 0 && <span className="text-slate-400"> · {audience.data.sample.slice(0, 5).join(', ')}{audience.data.count > 5 ? '…' : ''}</span>}
            </span>
          ) : (
            <span>Calculando público…</span>
          )
        ) : (
          <span>Enviada para <b className="text-slate-800">{c.sent_count}</b> paciente(s) em {dateTime(c.sent_at)}</span>
        )}
      </div>
    </Card>
  )
}
