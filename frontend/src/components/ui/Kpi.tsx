import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { money } from '@/lib/format'
import { Card } from './Card'

interface KpiProps {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  className?: string
  onClick?: () => void
}

export function Kpi({ label, value, hint, icon, className, onClick }: KpiProps) {
  return (
    <Card className={cn('p-4 sm:p-5', onClick && 'cursor-pointer transition-shadow hover:shadow-md hover:shadow-slate-200/60', className)} onClick={onClick}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {icon && <span className="text-slate-300">{icon}</span>}
      </div>
      <div className="mt-3 font-display text-[26px] sm:text-[32px] leading-none font-semibold tracking-tight text-ink tabular-nums">{value}</div>
      {hint && <div className="mt-1.5 text-xs text-slate-500">{hint}</div>}
    </Card>
  )
}

/** "R$" em cinza + número grande, como nos KPIs financeiros. */
export function Money({ cents, className, negative }: { cents: number; className?: string; negative?: boolean }) {
  return (
    <span className={cn('whitespace-nowrap tabular-nums', className)}>
      <span className="mr-[0.2em] align-[0.35em] text-[0.5em] font-medium text-slate-400">R$</span>
      {negative && cents > 0 ? '−' : ''}
      {money(Math.abs(cents))}
    </span>
  )
}

export function Delta({ value, suffix = 'p.p.', invert }: { value: number | null | undefined; suffix?: string; invert?: boolean }) {
  if (value === null || value === undefined) return <span className="text-slate-400">sem comparação</span>
  const good = invert ? value < 0 : value >= 0
  return (
    <span className={cn('font-medium', good ? 'text-emerald-600' : 'text-red-500')}>
      {value > 0 ? '+' : ''}
      {value} {suffix}
    </span>
  )
}
