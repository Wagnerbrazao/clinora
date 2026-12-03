import { AlertTriangle, Check, CheckCircle2, ChevronDown, Clock, Cpu, Sparkles, X, XCircle } from 'lucide-react'
import { useState } from 'react'
import { aiApi } from '@/api'
import { Badge, Button } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/cn'
import { relative, usd } from '@/lib/format'
import { AI_ACTION_KINDS, AI_SOURCES } from '@/lib/labels'
import type { AiAction } from '@/types'
import { AdjustModal } from './AdjustModal'
import { editableKeys } from './editable'
import { AI_INVALIDATE } from './invalidate'

const STATUS_CHIP: Record<AiAction['status'], { icon: React.ReactNode; label: string; cls: string }> = {
  PROPOSED: { icon: <span className="signal-dot" />, label: 'Aguardando você', cls: 'border-transparent bg-ink text-white' },
  APPROVED: { icon: <Check className="size-3.5" />, label: 'Aprovada', cls: 'border-brand-100 bg-brand-50 text-brand-700' },
  EXECUTED: { icon: <CheckCircle2 className="size-3.5" />, label: 'Concluído', cls: 'border-brand-100 bg-brand-50 text-brand-700' },
  REJECTED: { icon: <XCircle className="size-3.5" />, label: 'Recusada', cls: 'border-slate-200 text-slate-500' },
  FAILED: { icon: <AlertTriangle className="size-3.5" />, label: 'Falhou', cls: 'border-red-200 bg-red-50 text-red-600' },
}

export function AiActionCard({ action, compact }: { action: AiAction; compact?: boolean }) {
  const { can } = useAuth()
  const [why, setWhy] = useState(!compact)
  const [adjusting, setAdjusting] = useState(false)
  const approve = useAction((edits?: Record<string, unknown>) => aiApi.approve(action.id, edits), {
    success: (a) => (a.status === 'FAILED' ? `Falhou: ${a.error}` : 'Ação aprovada e executada'),
    invalidate: AI_INVALIDATE,
    onSuccess: () => setAdjusting(false),
  })
  const reject = useAction(() => aiApi.reject(action.id), { success: 'Sugestão recusada', invalidate: AI_INVALIDATE })
  const chip = STATUS_CHIP[action.status] ?? STATUS_CHIP.PROPOSED
  const pending = action.status === 'PROPOSED'
  const tokens = action.input_tokens + action.output_tokens
  const adjustable = editableKeys(action.payload).length > 0

  return (
    <div className={cn('animate-fade-in flex flex-col rounded-2xl border bg-white shadow-sm shadow-slate-200/50', pending ? 'border-slate-200 transition-shadow hover:shadow-md hover:shadow-slate-300/40' : 'border-slate-100 opacity-90')}>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
        <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium', chip.cls)}>
          {chip.icon}
          {chip.label}
        </span>
        <span className="text-xs text-slate-400">{relative(action.created_at)}</span>
      </div>
      <div className="flex-1 px-5 py-4">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
          <Sparkles className="size-3 text-brand-600" /> Sugestão da IA · {AI_ACTION_KINDS[action.kind] ?? action.kind}
        </p>
        <h3 className="mt-1.5 font-display text-[19px] leading-snug font-semibold tracking-tight text-ink">{action.title}</h3>
        {action.summary && <p className="mt-2 text-sm whitespace-pre-line text-slate-600">{action.summary}</p>}
        {action.reasoning && (
          <div className="mt-3">
            <button onClick={() => setWhy((v) => !v)} className="flex items-center gap-1 text-xs font-medium text-brand-700">
              Por que <ChevronDown className={cn('size-3.5 transition-transform', why && 'rotate-180')} />
            </button>
            {why && <p className="mt-1.5 rounded-xl border-l-2 border-brand-300 bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">{action.reasoning}</p>}
          </div>
        )}
        {action.error && <p className="mt-3 rounded-xl bg-red-50 p-3 text-xs text-red-600">{action.error}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
          <Badge tone="blue">{AI_SOURCES[action.source] ?? action.source}</Badge>
          {action.model && action.model !== 'regras' && (
            <span className="inline-flex items-center gap-1">
              <Cpu className="size-3" /> {action.model}
            </span>
          )}
          {tokens > 0 && <span>{tokens.toLocaleString('pt-BR')} tokens</span>}
          {action.cost_micro_usd > 0 && <span>{usd(action.cost_micro_usd)}</span>}
          {action.duration_ms > 0 && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" /> {(action.duration_ms / 1000).toFixed(1)}s
            </span>
          )}
          {action.decided_by_name && <span>· decidido por {action.decided_by_name}</span>}
        </div>
      </div>
      {pending && can('ai:approve') && (
        <div className="flex gap-2 px-5 pb-5">
          <Button variant="ghost" size="md" className="text-slate-500" icon={<X className="size-4" />} loading={reject.isPending} onClick={() => reject.mutate()}>
            Recusar
          </Button>
          {adjustable && (
            <Button variant="secondary" className="flex-1 bg-slate-100 border-transparent hover:bg-slate-200" onClick={() => setAdjusting(true)}>
              Ajustar
            </Button>
          )}
          <Button className="flex-1" loading={approve.isPending && !adjusting} onClick={() => approve.mutate(undefined)}>
            Aprovar
          </Button>
        </div>
      )}
      {adjusting && <AdjustModal action={action} loading={approve.isPending} onClose={() => setAdjusting(false)} onApprove={(edits) => approve.mutate(edits)} />}
    </div>
  )
}
