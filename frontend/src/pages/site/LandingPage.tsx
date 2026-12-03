import {
  ArrowRight, CalendarDays, ClipboardList, Globe, MessageCircle, ShieldCheck, SlidersHorizontal, Stethoscope, Wallet, Workflow,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/layouts/shell/Logo'
import { ApprovalDemo } from './components/ApprovalDemo'

const DAY = [
  { at: '07:30', title: 'Confirmações saem sozinhas', text: 'Cada paciente de amanhã recebe uma mensagem pelo nome no WhatsApp. As respostas mudam o status na agenda.' },
  { at: '09:12', title: 'Cancelou? O horário não fica vazio', text: 'A IA encontra quem está na lista de espera e propõe o encaixe. A recepção aprova com um clique.' },
  { at: '11:00', title: 'Consulta vira prontuário', text: 'O escriba organiza a conversa em nota SOAP. O profissional revisa e assina com PIN.' },
  { at: '14:40', title: 'Cobrança sem constrangimento', text: 'Pix e boleto vencidos ganham lembretes educados, no máximo três, e baixa automática quando pagos.' },
  { at: '18:00', title: 'O dia fecha com números', text: 'Atendimentos, faltas, caixa e a agenda de amanhã num resumo que chega antes de você sair.' },
]

const MODULES = [
  { icon: CalendarDays, title: 'Agenda e recepção', text: 'Agenda por profissional, sala de espera, painel de chamada e lista de espera com encaixe.' },
  { icon: Stethoscope, title: 'Prontuário', text: 'SOAP, receitas, atestados, fotos de antes e depois. Assinado, não muda mais.' },
  { icon: Wallet, title: 'Financeiro', text: 'Caixa do dia, cobranças Pix e boleto, repasse a profissionais e notas fiscais.' },
  { icon: Workflow, title: 'Comercial', text: 'Funil de leads, orçamentos, pacotes de sessões e campanhas segmentadas.' },
  { icon: MessageCircle, title: 'WhatsApp', text: 'Uma caixa de entrada para a equipe, com a IA respondendo a partir do que a clínica ensinou.' },
  { icon: Globe, title: 'Agendamento online', text: 'Link público com horários reais. O paciente marca e já recebe a anamnese para preencher.' },
]

const YEAR = new Date().getFullYear()

const AUTONOMY = [
  { label: 'Desligado', text: 'A IA não faz nada daquele tipo.' },
  { label: 'Pedir aprovação', text: 'A sugestão chega pronta e espera um clique.', on: true },
  { label: 'Automático', text: 'Para o que você já confia, a IA executa e registra.' },
]

export default function LandingPage() {
  return (
    <div className="min-h-full overflow-x-clip bg-white text-ink">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            <a href="#dia" className="hover:text-ink">Como funciona</a>
            <a href="#modulos" className="hover:text-ink">Módulos</a>
            <a href="#controle" className="hover:text-ink">Controle</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="hidden rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 sm:block">Entrar</Link>
            <Link to="/cadastro" className="rounded-xl bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink-soft">Criar conta</Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-16 pb-20 lg:grid-cols-[1.1fr_1fr] lg:pt-24">
        <div className="animate-rise">
          <p className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-800">
            <span className="size-1.5 rounded-full bg-brand-500" /> Gestão de clínicas com IA
          </p>
          <h1 className="mt-6 text-[40px] leading-[1.04] text-balance font-semibold sm:text-6xl lg:text-[68px]">
            Sua recepção nunca mais esquece ninguém.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
            Agenda, prontuário, financeiro e WhatsApp num só lugar — com uma IA que prepara confirmações, encaixes e cobranças para a sua equipe aprovar com um clique.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/cadastro" className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 font-medium text-white shadow-sm hover:bg-brand-700">
              Criar conta grátis <ArrowRight className="size-4" />
            </Link>
            <Link to="/login" className="inline-flex h-12 items-center rounded-xl border border-slate-200 px-6 font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50">
              Ver a clínica de demonstração
            </Link>
          </div>
          <p className="mt-5 text-sm text-slate-500">Sem cartão. Funciona no navegador, no computador da recepção ou no celular.</p>
        </div>
        <div className="relative overflow-hidden rounded-[28px] bg-ink p-5 sm:p-12">
          <div className="pointer-events-none absolute -top-10 -right-10 size-64 rounded-full bg-brand-500/30 blur-3xl" />
          <p className="relative mb-6 flex items-center gap-2 text-xs text-white/60">
            <span className="signal-dot" /> Fila de aprovação · Clínica Vida Plena
          </p>
          <ApprovalDemo className="relative" />
        </div>
      </section>

      <section id="dia" className="border-t border-slate-100 bg-canvas py-20">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="max-w-2xl text-4xl leading-tight font-semibold">Um dia de clínica com a Clinora</h2>
          <p className="mt-3 max-w-2xl text-slate-600">O que acontece enquanto a equipe está atendendo — e o que chega para ela decidir.</p>
          <ol className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-slate-200 bg-slate-200 md:grid-cols-5">
            {DAY.map((d) => (
              <li key={d.at} className="bg-white p-6">
                <time className="font-mono text-sm font-medium text-brand-700">{d.at}</time>
                <p className="mt-4 font-display text-lg leading-snug font-semibold">{d.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{d.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="modulos" className="py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-xl text-4xl leading-tight font-semibold">Tudo o que a clínica usa, no mesmo lugar</h2>
            <p className="max-w-sm text-slate-600">Sem planilha paralela, sem caderno na recepção, sem cinco sistemas que não conversam.</p>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-slate-200/80 p-6 transition-colors hover:border-brand-200 hover:bg-brand-50/40">
                <span className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon className="size-5" />
                </span>
                <p className="mt-5 font-display text-lg font-semibold">{title}</p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="controle" className="px-5 pb-20">
        <div className="mx-auto grid max-w-6xl gap-12 rounded-[32px] bg-ink px-8 py-14 text-white sm:px-14 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl leading-tight font-semibold">
              Você escolhe <span className="text-signal">quanto</span> a IA pode fazer.
            </h2>
            <p className="mt-4 max-w-md leading-relaxed text-white/65">
              Cada tipo de ação tem seu próprio nível de autonomia. E cada decisão fica registrada: o que foi feito, por quê, quem aprovou, quanto tempo levou e quanto custou.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-white/80">
              <li className="flex items-center gap-3"><ShieldCheck className="size-4 text-signal" /> Permissões por cargo e por pessoa</li>
              <li className="flex items-center gap-3"><ClipboardList className="size-4 text-signal" /> Auditoria de acesso a prontuários</li>
              <li className="flex items-center gap-3"><SlidersHorizontal className="size-4 text-signal" /> Sem chave de IA, tudo continua funcionando por regras</li>
            </ul>
          </div>
          <div className="space-y-3 self-center">
            {AUTONOMY.map((a) => (
              <div key={a.label} className={a.on ? 'rounded-2xl bg-white p-5 text-ink' : 'rounded-2xl border border-white/10 p-5'}>
                <div className="flex items-center justify-between">
                  <p className="font-display text-lg font-semibold">{a.label}</p>
                  <span className={a.on ? 'rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-medium text-signal' : 'size-4 rounded-full border border-white/25'}>
                    {a.on ? 'padrão' : ''}
                  </span>
                </div>
                <p className={a.on ? 'mt-1 text-sm text-slate-600' : 'mt-1 text-sm text-white/60'}>{a.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-100 py-20 text-center">
        <div className="mx-auto max-w-2xl px-5">
          <h2 className="text-4xl leading-tight font-semibold">Comece hoje com a sua agenda de amanhã</h2>
          <p className="mt-4 text-slate-600">Crie a conta, cadastre profissionais e serviços e mande o link de agendamento. A clínica já começa com funil, automações e anamnese prontos.</p>
          <Link to="/cadastro" className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-7 font-medium text-white hover:bg-brand-700">
            Criar conta grátis <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-slate-500">
          <Logo className="scale-90 origin-left" />
          <p>© {YEAR} Clinora · Feito para clínicas brasileiras</p>
        </div>
      </footer>
    </div>
  )
}
