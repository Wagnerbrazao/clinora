import { Check, Send, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { quotesApi } from '@/api'
import { Badge, Button, Card } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { brl, date } from '@/lib/format'
import type { Quote } from '@/types'
import { QUOTE_STATUS } from '../quoteStatus'

export function QuoteCard({ quote, canWrite }: { quote: Quote; canWrite: boolean }) {
  const inv = [['quotes'], ['packages'], ['patients', quote.patient]]
  const send = useAction(() => quotesApi.send(quote.id), { success: 'Orçamento enviado por WhatsApp', invalidate: inv })
  const approve = useAction(() => quotesApi.approve(quote.id), {
    success: quote.items.some((i) => i.quantity > 1) ? 'Aprovado — pacotes de sessões criados' : 'Orçamento aprovado',
    invalidate: inv,
  })
  const reject = useAction(() => quotesApi.reject(quote.id), { success: 'Orçamento recusado', invalidate: inv })
  const remove = useAction(() => quotesApi.remove(quote.id), { success: 'Orçamento excluído', invalidate: inv })
  const st = QUOTE_STATUS[quote.status]
  const open = quote.status === 'DRAFT' || quote.status === 'SENT'

  return (
    <Card className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={`/pacientes/${quote.patient}`} className="block truncate text-sm font-semibold hover:text-brand-600">
            {quote.patient_name}
          </Link>
          <p className="text-xs text-slate-400">
            #{quote.id} · {date(quote.created_at)}
            {quote.valid_until && ` · válido até ${date(quote.valid_until)}`}
          </p>
        </div>
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>
      <ul className="mt-4 flex-1 space-y-1.5 text-sm">
        {quote.items.map((i, idx) => (
          <li key={i.id ?? idx} className="flex justify-between gap-2 text-slate-600">
            <span className="truncate">
              {i.quantity}× {i.description}
            </span>
            <span className="tabular-nums">{brl(i.quantity * i.unit_cents)}</span>
          </li>
        ))}
        {quote.discount_cents > 0 && (
          <li className="flex justify-between text-emerald-600">
            <span>Desconto</span>
            <span className="tabular-nums">− {brl(quote.discount_cents)}</span>
          </li>
        )}
      </ul>
      <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
        <span className="text-xs text-slate-500">Total</span>
        <span className="text-xl font-semibold tabular-nums">{brl(quote.total_cents)}</span>
      </div>
      {canWrite && open && (
        <div className="mt-4 flex flex-wrap gap-2">
          {quote.status === 'DRAFT' && (
            <Button size="sm" variant="secondary" icon={<Send className="size-3.5" />} loading={send.isPending} onClick={() => send.mutate()}>
              Enviar
            </Button>
          )}
          <Button size="sm" icon={<Check className="size-3.5" />} loading={approve.isPending} onClick={() => approve.mutate()}>
            Aprovar
          </Button>
          <Button size="sm" variant="ghost" icon={<X className="size-3.5" />} loading={reject.isPending} onClick={() => reject.mutate()}>
            Recusar
          </Button>
          {quote.status === 'DRAFT' && (
            <Button size="sm" variant="ghost" className="ml-auto text-slate-400" icon={<Trash2 className="size-3.5" />} onClick={() => remove.mutate()} aria-label="Excluir" />
          )}
        </div>
      )}
    </Card>
  )
}
