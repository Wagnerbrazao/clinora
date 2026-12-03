import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface Props {
  title: ReactNode
  subtitle?: ReactNode
  aside?: ReactNode
  icon?: ReactNode
  selected?: boolean
  onClick: () => void
}

export function OptionCard({ title, subtitle, aside, icon, selected, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-2xl border bg-white p-4 text-left transition-all hover:border-brand-300 hover:shadow-md hover:shadow-brand-500/5',
        selected ? 'border-brand-500 ring-4 ring-brand-500/10' : 'border-slate-200',
      )}
    >
      {icon}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {aside && <span className="text-sm font-medium text-slate-700">{aside}</span>}
      <ChevronRight className="size-4 text-slate-300" />
    </button>
  )
}
