import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface TabItem<K extends string> {
  key: K
  label: ReactNode
  count?: number
}

interface TabsProps<K extends string> {
  items: TabItem<K>[]
  value: K
  onChange: (key: K) => void
  className?: string
}

export function Tabs<K extends string>({ items, value, onChange, className }: TabsProps<K>) {
  return (
    <div className={cn('scrollbar-thin flex gap-1 overflow-x-auto border-b border-slate-200', className)}>
      {items.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            '-mb-px flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors',
            value === t.key ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-800',
          )}
        >
          {t.label}
          {t.count !== undefined && t.count > 0 && (
            <span className={cn('rounded-full px-1.5 text-[10px]', value === t.key ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-500')}>{t.count}</span>
          )}
        </button>
      ))}
    </div>
  )
}

interface SegmentedProps<K extends string> {
  items: { key: K; label: ReactNode }[]
  value: K
  onChange: (key: K) => void
  className?: string
}

export function Segmented<K extends string>({ items, value, onChange, className }: SegmentedProps<K>) {
  return (
    <div className={cn('scrollbar-none inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1', className)}>
      {items.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            'shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all',
            value === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
