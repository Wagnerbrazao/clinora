import { ChevronDown, FlaskConical } from 'lucide-react'
import { useState } from 'react'
import { conversationsApi } from '@/api'
import { Button, Input, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { cn } from '@/lib/cn'

/** Simula uma mensagem de paciente chegando no WhatsApp (testa o atendimento da IA). */
export function SimulatePanel({ onSent }: { onSent: (conversationId: number) => void }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ phone: '11988887777', name: 'Paciente Teste', body: 'Oi! Queria marcar uma consulta para amanhã à tarde, tem horário?' })
  const sim = useAction(conversationsApi.simulate, {
    success: 'Mensagem recebida — a IA vai analisar',
    invalidate: [['conversations'], ['ai']],
    onSuccess: (r) => {
      onSent(r.conversation)
      setForm((f) => ({ ...f, body: '' }))
    },
  })
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium text-slate-700">
        <FlaskConical className="size-4 text-violet-500" />
        <span className="flex-1 text-left">Simular mensagem de paciente</span>
        <ChevronDown className={cn('size-4 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <form
          className="grid gap-3 border-t border-slate-100 p-4 md:grid-cols-[180px_180px_1fr_auto] md:items-end"
          onSubmit={(e) => {
            e.preventDefault()
            sim.mutate(form)
          }}
        >
          <Input label="Telefone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Nome" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Textarea label="Mensagem" rows={1} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <Button type="submit" loading={sim.isPending} disabled={!form.phone || !form.body.trim()}>
            Simular
          </Button>
        </form>
      )}
    </div>
  )
}
