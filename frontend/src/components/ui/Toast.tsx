import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import { cn } from '@/lib/cn'
import { dismiss, getToasts, subscribeToasts } from './toastStore'

const icons = {
  success: <CheckCircle2 className="size-5 text-emerald-500" />,
  error: <AlertCircle className="size-5 text-red-500" />,
  info: <Info className="size-5 text-brand-500" />,
}

export function Toaster() {
  const list = useSyncExternalStore(subscribeToasts, getToasts)
  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {list.map((t) => (
        <div
          key={t.id}
          className={cn('animate-fade-in pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg shadow-slate-900/5', t.kind === 'error' ? 'border-red-100' : 'border-slate-200')}
        >
          {icons[t.kind]}
          <p className="flex-1 text-sm text-slate-700">{t.message}</p>
          <button onClick={() => dismiss(t.id)} className="text-slate-300 hover:text-slate-500" aria-label="Fechar">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
