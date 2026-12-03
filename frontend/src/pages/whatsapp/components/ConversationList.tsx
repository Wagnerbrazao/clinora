import { Bot, Search } from 'lucide-react'
import { useState } from 'react'
import { Avatar, Input, Spinner } from '@/components/ui'
import { useDebounce } from '@/hooks/useDebounce'
import { cn } from '@/lib/cn'
import { phone, relative } from '@/lib/format'
import type { Conversation } from '@/types'
import { useQuery } from '@tanstack/react-query'
import { conversationsApi } from '@/api'

interface Props {
  selected: number | null
  onSelect: (id: number) => void
}

export function ConversationList({ selected, onSelect }: Props) {
  const [term, setTerm] = useState('')
  const search = useDebounce(term.trim(), 300)
  const { data = [], isLoading } = useQuery({
    queryKey: ['conversations', 'list', search],
    queryFn: () => conversationsApi.list({ search: search || undefined }),
    refetchInterval: 10_000,
  })

  return (
    <div className="flex h-full w-full flex-col border-r border-slate-100 md:w-80">
      <div className="border-b border-slate-100 p-3">
        <Input placeholder="Buscar conversa" value={term} onChange={(e) => setTerm(e.target.value)} leading={<Search className="size-4" />} />
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {isLoading && (
          <div className="flex justify-center p-6">
            <Spinner className="text-slate-300" />
          </div>
        )}
        {!isLoading && !data.length && <p className="p-6 text-center text-sm text-slate-400">Nenhuma conversa ainda</p>}
        {data.map((c) => (
          <ConversationItem key={c.id} c={c} active={c.id === selected} onClick={() => onSelect(c.id)} />
        ))}
      </div>
    </div>
  )
}

function ConversationItem({ c, active, onClick }: { c: Conversation; active: boolean; onClick: () => void }) {
  const last = c.last_message
  return (
    <button
      onClick={onClick}
      className={cn('flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left transition-colors', active ? 'bg-brand-50/70' : 'hover:bg-slate-50')}
    >
      <Avatar name={c.contact_name} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className={cn('truncate text-sm', c.unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-800')}>{c.contact_name || phone(c.phone)}</span>
          <span className="shrink-0 text-[11px] text-slate-400">{relative(c.last_message_at)}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <p className="flex-1 truncate text-xs text-slate-500">
            {last ? (
              <>
                {last.author === 'AI' && <span className="font-medium text-brand-600">IA: </span>}
                {last.author === 'STAFF' && <span className="font-medium text-slate-600">Você: </span>}
                {last.body}
              </>
            ) : (
              phone(c.phone)
            )}
          </p>
          {c.ai_enabled && <Bot className="size-3.5 shrink-0 text-brand-400" aria-label="IA atendendo" />}
          {c.unread > 0 && <span className="rounded-full bg-brand-500 px-1.5 text-[10px] font-semibold text-white">{c.unread}</span>}
        </div>
      </div>
    </button>
  )
}
