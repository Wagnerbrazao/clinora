import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

export function AiSuggestionsCard({ pending }: { pending: number }) {
  return (
    <Link to="/ia" className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-ink p-5 text-white">
      <div className="pointer-events-none absolute -right-16 -bottom-20 size-56 rounded-full bg-brand-500/25 blur-3xl" />
      <div className="relative flex items-center gap-2 text-xs font-medium text-white/60">
        <span className="signal-dot" /> {pending ? 'Aguardando você' : 'IA em dia'}
      </div>
      <div className="relative mt-5">
        <p className="font-display text-5xl leading-none font-semibold tabular-nums">{pending}</p>
        <p className="mt-2 text-sm text-white/75">{pending === 1 ? 'sugestão da IA para revisar' : 'sugestões da IA para revisar'}</p>
      </div>
      <span className="relative mt-5 inline-flex items-center gap-1 text-sm font-medium text-signal group-hover:gap-2">
        Revisar agora <ArrowRight className="size-4 transition-all" />
      </span>
    </Link>
  )
}
