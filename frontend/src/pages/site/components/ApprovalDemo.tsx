import { Check, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'

/** Demonstração viva do fluxo central: a IA propõe, alguém aprova, a ação acontece. */
const STEPS = [
  { kind: 'Encaixe da lista de espera', title: 'Encaixar Laura Mendes amanhã às 16h com a Dra. Helena?', why: 'Rafael cancelou às 9h12. Laura é a primeira da lista de espera e prefere a tarde.' },
  { kind: 'Confirmação de consulta', title: 'Pedir confirmação a 14 pacientes de amanhã', why: 'Consultas nas próximas 24h ainda sem confirmação. Mensagem personalizada por paciente.' },
  { kind: 'Cobrança em aberto', title: 'Enviar Pix de R$ 350,00 para Bruno Costa', why: 'Consulta de 18/11 vencida há 6 dias. Primeiro lembrete de três.' },
]

export function ApprovalDemo({ className }: { className?: string }) {
  const [i, setI] = useState(0)
  const [approved, setApproved] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setApproved(true), 2600)
    const t2 = setTimeout(() => {
      setApproved(false)
      setI((v) => (v + 1) % STEPS.length)
    }, 4600)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [i])

  const s = STEPS[i]
  return (
    <div className={cn('relative', className)} aria-live="polite">
      <div className="absolute inset-x-6 -bottom-3 h-full rounded-3xl bg-white/10" />
      <div key={i} className="animate-rise relative rounded-3xl bg-white p-6 text-left text-ink shadow-2xl shadow-black/30">
        <div className="flex items-center justify-between">
          <span
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-300',
              approved ? 'bg-brand-50 text-brand-700' : 'bg-ink text-white',
            )}
          >
            {approved ? <Check className="size-3.5" /> : <span className="signal-dot" />}
            {approved ? 'Concluído' : 'Aguardando você'}
          </span>
          <span className="font-mono text-[11px] text-slate-400">agora</span>
        </div>
        <p className="mt-5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
          <Sparkles className="size-3 text-brand-600" /> {s.kind}
        </p>
        <p className="mt-1.5 font-display text-[22px] leading-snug font-semibold tracking-tight">{s.title}</p>
        <p className="mt-3 rounded-xl border-l-2 border-brand-300 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">{s.why}</p>
        <div className="mt-5 flex gap-2">
          <span className={cn('flex h-10 flex-1 items-center justify-center rounded-xl bg-slate-100 text-sm font-medium text-slate-600 transition-opacity', approved && 'opacity-40')}>
            Ajustar
          </span>
          <span
            className={cn(
              'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-medium transition-all duration-300',
              approved ? 'bg-brand-50 text-brand-700' : 'bg-brand-600 text-white',
            )}
          >
            {approved && <Check className="size-4" />}
            {approved ? 'Aprovado' : 'Aprovar'}
          </span>
        </div>
      </div>
    </div>
  )
}
