import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '@/layouts/shell/Logo'
import { ApprovalDemo } from '@/pages/site/components/ApprovalDemo'

const YEAR = new Date().getFullYear()

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-full bg-white lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link to="/site" aria-label="Clinora — página inicial">
          <Logo />
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-[34px] leading-tight font-semibold text-ink">{title}</h1>
          <p className="mt-2 mb-8 text-[15px] text-slate-500">{subtitle}</p>
          {children}
        </div>
        <p className="text-xs text-slate-400">© {YEAR} Clinora · Gestão de clínicas com IA</p>
      </div>
      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -top-32 -right-32 size-[28rem] rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 left-10 size-80 rounded-full bg-signal/10 blur-3xl" />
        <p className="relative flex items-center gap-2 text-sm text-white/60">
          <span className="signal-dot" /> Enquanto você atende, a Clinora organiza o resto.
        </p>
        <div className="relative mx-auto w-full max-w-md">
          <ApprovalDemo />
        </div>
        <div className="relative">
          <h2 className="max-w-lg text-[40px] leading-[1.08] font-semibold">
            A IA sugere. <span className="text-signal">Sua equipe decide.</span>
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
            Confirmações, encaixes, cobranças e respostas no WhatsApp chegam prontas para um clique — e tudo fica registrado.
          </p>
        </div>
      </div>
    </div>
  )
}
