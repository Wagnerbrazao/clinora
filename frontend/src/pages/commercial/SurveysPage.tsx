import { useQuery } from '@tanstack/react-query'
import { Smile } from 'lucide-react'
import { surveysApi } from '@/api'
import { Badge, Card, CardHeader, EmptyState, Kpi, PageHeader, PageLoader, Table } from '@/components/ui'
import { cn } from '@/lib/cn'
import { dateTime } from '@/lib/format'

function scoreTone(s: number | null) {
  if (s === null) return 'gray' as const
  return s >= 9 ? ('green' as const) : s >= 7 ? ('amber' as const) : ('red' as const)
}

function npsColor(n: number | null) {
  if (n === null) return 'text-slate-400'
  return n >= 50 ? 'text-emerald-600' : n >= 0 ? 'text-amber-600' : 'text-red-600'
}

export default function SurveysPage() {
  const nps = useQuery({ queryKey: ['surveys', 'nps'], queryFn: surveysApi.nps })
  const list = useQuery({ queryKey: ['surveys', 'list'], queryFn: surveysApi.list })
  if (nps.isLoading) return <PageLoader />
  const s = nps.data
  const answered = (list.data ?? []).filter((x) => x.score !== null)
  const promoters = answered.filter((x) => x.score! >= 9).length
  const detractors = answered.filter((x) => x.score! <= 6).length

  return (
    <>
      <PageHeader title="Pesquisas de satisfação" subtitle="NPS enviado automaticamente após cada consulta" />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="NPS" value={<span className={npsColor(s?.nps ?? null)}>{s?.nps ?? '—'}</span>} hint={s?.nps === null || s?.nps === undefined ? "Aparece com as primeiras respostas" : "% promotores − % detratores"} />
        <Kpi label="Nota média" value={s?.average ? s.average.toLocaleString('pt-BR') : '—'} hint="de 0 a 10" />
        <Kpi label="Respostas" value={s?.responses ?? 0} hint={s?.sent ? `${s.sent} enviadas · ${Math.round(((s.responses ?? 0) * 100) / s.sent)}% responderam` : 'Nenhuma pesquisa enviada ainda'} />
        <Kpi label="Promotores / detratores" value={answered.length ? <span><span className="text-emerald-600">{promoters}</span><span className="text-slate-300"> / </span><span className="text-red-500">{detractors}</span></span> : '—'} hint="notas 9–10 / 0–6" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader title="Por profissional" />
          <div className="space-y-2 px-5 pb-5">
            {!s?.by_professional.length && <p className="rounded-xl bg-slate-50 px-3 py-4 text-sm text-slate-500">As notas por profissional aparecem aqui quando os pacientes responderem.</p>}
            {s?.by_professional.map((p) => (
              <div key={p.professional ?? '-'} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-800">{p.professional ?? 'Sem profissional'}</p>
                  <p className="text-xs text-slate-400">{p.responses} resposta(s) · média {p.average.toLocaleString('pt-BR')}</p>
                </div>
                <span className={cn('text-xl font-semibold tabular-nums', npsColor(p.nps))}>{p.nps ?? '—'}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Respostas" />
          {list.isLoading ? (
            <PageLoader />
          ) : (
            <Table
              rows={list.data ?? []}
              rowKey={(x) => x.id}
              empty={<EmptyState icon={<Smile className="size-5" />} title="Nenhuma pesquisa enviada" description="A pesquisa sai pelo WhatsApp depois de cada consulta concluída." />}
              columns={[
                { key: 'p', header: 'Paciente', render: (x) => <span className="font-medium text-slate-900">{x.patient_name}</span> },
                { key: 'pr', header: 'Profissional', render: (x) => x.professional_name ?? '—' },
                { key: 's', header: 'Nota', align: 'center', render: (x) => (x.score === null ? <Badge>Aguardando</Badge> : <Badge tone={scoreTone(x.score)}>{x.score}</Badge>) },
                { key: 'c', header: 'Comentário', render: (x) => <span className="text-slate-600">{x.comment || '—'}</span> },
                { key: 'd', header: 'Respondida', render: (x) => <span className="text-xs text-slate-500">{x.answered_at ? dateTime(x.answered_at) : '—'}</span> },
              ]}
            />
          )}
        </Card>
      </div>
    </>
  )
}
