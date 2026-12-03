import type { ReactNode } from 'react'
import { Logo } from './shell/Logo'

/** Moldura das páginas públicas (agendamento, formulário, pesquisa). */
export function PublicLayout({ title, subtitle, children }: { title?: ReactNode; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-full bg-gradient-to-b from-brand-50/70 via-canvas to-canvas">
      <div className="mx-auto max-w-2xl px-4 py-8 md:py-12">
        {(title || subtitle) && (
          <div className="mb-6 text-center">
            {title && <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>}
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
        )}
        {children}
        <a href="/site" className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-slate-600">
          Tecnologia <Logo className="origin-left scale-75" />
        </a>
      </div>
    </div>
  )
}
