import { Sparkles } from 'lucide-react'
import { cn } from '@/lib/cn'
import { time } from '@/lib/format'
import type { Message } from '@/types'

export function MessageBubble({ m }: { m: Message }) {
  if (m.author === 'SYSTEM') {
    return (
      <div className="flex justify-center">
        <div className="max-w-[80%] rounded-xl bg-slate-100 px-3 py-2 text-center text-xs whitespace-pre-line text-slate-500">
          {m.body}
          <span className="ml-2 text-[10px] text-slate-400">{time(m.created_at)}</span>
        </div>
      </div>
    )
  }
  const mine = m.author !== 'CONTACT'
  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm',
          m.author === 'CONTACT' && 'rounded-bl-md border border-slate-200 bg-white text-slate-800',
          m.author === 'STAFF' && 'rounded-br-md bg-brand-500 text-white',
          m.author === 'AI' && 'rounded-br-md border border-brand-100 bg-brand-50 text-slate-800',
        )}
      >
        {m.author === 'AI' && (
          <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-brand-600">
            <Sparkles className="size-3" /> IA
          </p>
        )}
        {m.author === 'STAFF' && m.author_name && <p className="mb-1 text-[11px] font-medium text-white/80">{m.author_name}</p>}
        <p className="leading-relaxed whitespace-pre-line">{m.body}</p>
        <p className={cn('mt-1 text-right text-[10px]', m.author === 'STAFF' ? 'text-white/70' : 'text-slate-400')}>{time(m.created_at)}</p>
      </div>
    </div>
  )
}
