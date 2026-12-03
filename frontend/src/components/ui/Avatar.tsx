import { cn } from '@/lib/cn'
import { initials } from '@/lib/format'

export function Avatar({ name, color, className }: { name: string | null | undefined; color?: string; className?: string }) {
  return (
    <span
      className={cn('inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold', !color && 'bg-brand-50 text-brand-600', className)}
      style={color ? { backgroundColor: `${color}1a`, color } : undefined}
    >
      {initials(name)}
    </span>
  )
}
