import { CornerDownLeft, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { aiApi } from '@/api'
import { AiActionCard } from '@/components/ai/AiActionCard'
import { AI_INVALIDATE } from '@/components/ai/invalidate'
import { Modal, Spinner } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { AssistantReply } from '@/types'

const EXAMPLES = [
  'Confirme as consultas de amanhã',
  'Quem faltou esta semana? Ofereça um novo horário',
  'Cobre os pacientes com pagamento vencido',
  'Encaixe alguém da lista de espera no primeiro horário livre',
]

/** Botão "Pedir à IA" (Ctrl+K) → POST /ai/assistant. */
export function AssistantCommand() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-400 transition-colors hover:border-brand-300"
      >
        <Sparkles className="size-4 text-brand-500" />
        <span className="flex-1 truncate text-left">Pedir à IA…</span>
        <kbd className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:block">Ctrl K</kbd>
      </button>
      {open && <AssistantDialog onClose={() => setOpen(false)} />}
    </>
  )
}

function AssistantDialog({ onClose }: { onClose: () => void }) {
  const [command, setCommand] = useState('')
  const [reply, setReply] = useState<AssistantReply | null>(null)
  const ask = useAction(aiApi.assistant, { invalidate: AI_INVALIDATE, onSuccess: setReply })
  const submit = (text = command) => {
    if (text.trim().length < 3) return
    setCommand(text)
    ask.mutate(text.trim())
  }
  return (
    <Modal open onClose={onClose} size="lg">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="-mx-6 -mt-5 flex items-center gap-3 border-b border-slate-100 px-6 py-4"
      >
        <Sparkles className="size-5 text-brand-500" />
        <input
          autoFocus
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          placeholder="O que você quer que a IA faça?"
          className="flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
        />
        {ask.isPending ? <Spinner className="size-5 text-brand-500" /> : <CornerDownLeft className="size-4 text-slate-300" />}
      </form>
      <div className="scrollbar-thin max-h-[60vh] space-y-4 overflow-y-auto pt-5">
        {!reply && !ask.isPending && (
          <div className="space-y-1">
            <p className="mb-2 text-xs font-medium text-slate-400">Experimente</p>
            {EXAMPLES.map((ex) => (
              <button key={ex} onClick={() => submit(ex)} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-50">
                {ex}
              </button>
            ))}
          </div>
        )}
        {ask.isPending && <p className="text-sm text-slate-500">A IA está analisando a agenda, financeiro e conversas…</p>}
        {reply && (
          <>
            <div className="rounded-2xl bg-brand-50/60 p-4 text-sm leading-relaxed whitespace-pre-line text-slate-700">{reply.reply}</div>
            {reply.actions.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-medium text-slate-500">{reply.actions.length} ação(ões) criada(s) — tudo passa pela sua aprovação</p>
                {reply.actions.map((a) => (
                  <AiActionCard key={a.id} action={a} compact />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
