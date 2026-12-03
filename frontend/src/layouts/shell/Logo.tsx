import { cn } from '@/lib/cn'

/** Marca Clinora: um "C" aberto que se fecha num ponto de sinal — o cuidado que não esquece ninguém. */
export function LogoMark({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex size-9 items-center justify-center rounded-xl', inverted ? 'bg-white/10 ring-1 ring-white/15' : 'bg-ink', className)}>
      <svg viewBox="0 0 32 32" className="size-[70%]" aria-hidden>
        <path d="M21.6 11.2A7.5 7.5 0 1 0 21.6 20.8" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="22.4" cy="16" r="2.6" fill="var(--color-signal)" />
      </svg>
    </span>
  )
}

export function Logo({ className, inverted }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark inverted={inverted} />
      <span className={cn('font-display text-xl font-semibold tracking-tight', inverted ? 'text-white' : 'text-ink')}>clinora</span>
    </span>
  )
}
