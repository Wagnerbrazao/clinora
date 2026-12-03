import { time } from '@/lib/format'
import type { PanelCall } from '@/types'

export function CallHistory({ calls }: { calls: PanelCall[] }) {
  return (
    <div className="flex h-full flex-col rounded-[2rem] bg-white/10 p-6 ring-1 ring-white/15">
      <p className="mb-4 text-sm font-semibold tracking-widest text-white/60 uppercase">Últimas chamadas</p>
      {!calls.length && <p className="text-lg text-white/40">Nenhuma chamada anterior hoje</p>}
      <ul className="space-y-3">
        {calls.map((c) => (
          <li key={c.id} className="rounded-2xl bg-white/10 px-5 py-4">
            <p className="truncate text-2xl font-semibold text-white">{c.patient}</p>
            <p className="mt-1 flex justify-between text-base text-white/60">
              <span className="truncate">{c.room} · {c.professional}</span>
              <span className="tabular-nums">{time(c.called_at)}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
