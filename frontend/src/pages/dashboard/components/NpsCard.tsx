import { Smile } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardHeader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/cn'
import type { NpsSummary } from '@/types'

export function NpsCard({ nps }: { nps: NpsSummary }) {
  const { can } = useAuth()
  const tone = nps.nps === null ? 'text-slate-300' : nps.nps >= 75 ? 'text-emerald-600' : nps.nps >= 50 ? 'text-brand-600' : nps.nps >= 0 ? 'text-amber-600' : 'text-red-500'
  return (
    <Card>
      <CardHeader
        title="NPS"
        subtitle="Satisfação dos pacientes"
        icon={<Smile className="size-4" />}
        action={can('commercial:read') && (
          <Link to="/comercial/pesquisas" className="text-xs font-medium text-brand-600 hover:underline">
            Detalhes
          </Link>
        )}
      />
      {nps.responses === 0 ? (
        <p className="px-5 pb-5 text-sm text-slate-500">
          {nps.sent ? `${nps.sent} pesquisas enviadas, aguardando as primeiras respostas.` : 'A nota aparece aqui quando os pacientes responderem à pesquisa enviada após a consulta.'}
        </p>
      ) : (
      <div className="flex items-end gap-4 px-5 pb-5">
        <span className={cn('text-5xl font-semibold tracking-tight tabular-nums', tone)}>{nps.nps ?? '—'}</span>
        <div className="pb-1.5 text-xs text-slate-500">
          <p>Nota média {nps.average.toLocaleString('pt-BR')}</p>
          <p>
            {nps.responses} respostas de {nps.sent} enviadas
          </p>
        </div>
      </div>
      )}
    </Card>
  )
}
