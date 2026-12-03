import { cn } from '@/lib/cn'

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="mb-6">
      <div className="flex gap-1.5">
        {steps.map((s, i) => (
          <div key={s} className={cn('h-1.5 flex-1 rounded-full transition-colors', i <= current ? 'bg-brand-500' : 'bg-slate-200')} />
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Passo {current + 1} de {steps.length} · <span className="font-medium text-slate-700">{steps[current]}</span>
      </p>
    </div>
  )
}
