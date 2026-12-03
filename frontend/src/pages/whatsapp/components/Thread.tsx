import { useQuery } from '@tanstack/react-query'
import { Bot, ExternalLink, MessageCircle, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { conversationsApi } from '@/api'
import { Avatar, Button, EmptyState, PageLoader, Switch } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { phone } from '@/lib/format'
import { MessageBubble } from './MessageBubble'

export function Thread({ id }: { id: number | null }) {
  if (id === null) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <EmptyState icon={<MessageCircle className="size-5" />} title="Selecione uma conversa" description="Equipe e IA atendem no mesmo número da clínica." />
      </div>
    )
  }
  return <ThreadView key={id} id={id} />
}

function ThreadView({ id }: { id: number }) {
  const { can } = useAuth()
  const [body, setBody] = useState('')
  const bottom = useRef<HTMLDivElement>(null)
  const { data, isLoading } = useQuery({
    queryKey: ['conversations', 'detail', id],
    queryFn: () => conversationsApi.get(id),
    refetchInterval: 4_000,
  })
  const count = data?.messages.length ?? 0
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [count])

  const send = useAction((text: string) => conversationsApi.send(id, text), {
    invalidate: [['conversations']],
    onSuccess: () => setBody(''),
  })
  const toggleAi = useAction((ai_enabled: boolean) => conversationsApi.update(id, { ai_enabled }), {
    success: (c) => (c.ai_enabled ? 'IA voltou a atender esta conversa' : 'IA pausada — a equipe assume'),
    invalidate: [['conversations']],
  })

  if (isLoading || !data) return <div className="flex-1"><PageLoader /></div>
  const writable = can('whatsapp:write')

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-3">
        <Avatar name={data.contact_name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{data.contact_name}</p>
          <p className="text-xs text-slate-400">{phone(data.phone)}</p>
        </div>
        {data.patient && (
          <Link to={`/pacientes/${data.patient}`} className="hidden items-center gap-1 text-xs font-medium text-brand-600 hover:underline sm:flex">
            {data.patient_name ?? 'Ver paciente'} <ExternalLink className="size-3" />
          </Link>
        )}
        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600">
          <Bot className="size-4 text-brand-500" /> IA atendendo
          <Switch checked={data.ai_enabled} disabled={!writable || toggleAi.isPending} onChange={(v) => toggleAi.mutate(v)} label="IA atendendo" />
        </label>
      </div>
      <div className="scrollbar-thin flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-5 py-5">
        {data.messages.map((m) => (
          <MessageBubble key={m.id} m={m} />
        ))}
        <div ref={bottom} />
      </div>
      {writable && (
        <form
          className="flex items-end gap-2 border-t border-slate-100 p-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (body.trim()) send.mutate(body.trim())
          }}
        >
          <textarea
            rows={1}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                if (body.trim()) send.mutate(body.trim())
              }
            }}
            placeholder={data.ai_enabled ? 'Escreva para assumir a conversa…' : 'Escreva uma mensagem…'}
            className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 focus:outline-none"
          />
          <Button type="submit" loading={send.isPending} disabled={!body.trim()} icon={<Send className="size-4" />}>
            Enviar
          </Button>
        </form>
      )}
    </div>
  )
}
