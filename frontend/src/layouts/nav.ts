import {
  BadgeCheck, BarChart3, BookOpen, Boxes, Briefcase, Building2, CalendarDays, ClipboardList, Contact, FileSignature,
  FileText, Filter, Gauge, HandCoins, Home, Inbox, KeyRound, ListChecks, type LucideIcon, Megaphone, MessageCircle,
  Receipt, RotateCcw, Settings, ShieldCheck, SlidersHorizontal, Sparkles, Stethoscope, Store, Users,
  UserRoundCheck, Wallet, Workflow, Clock, Smile, Landmark,
} from 'lucide-react'

export interface NavPage {
  path: string
  label: string
  icon: LucideIcon
  perm?: string
  end?: boolean
}

export interface NavModule {
  key: string
  label: string
  icon: LucideIcon
  base: string
  pages: NavPage[]
}

export const MODULES: NavModule[] = [
  {
    key: 'operacional',
    label: 'Operacional',
    icon: Building2,
    base: '/',
    pages: [
      { path: '/', label: 'Início', icon: Home, perm: 'dashboard:read', end: true },
      { path: '/agenda', label: 'Agenda', icon: CalendarDays, perm: 'agenda:read' },
      { path: '/recepcao', label: 'Recepção', icon: UserRoundCheck, perm: 'reception:operate' },
      { path: '/lista-de-espera', label: 'Lista de espera', icon: Clock, perm: 'agenda:write' },
      { path: '/pacientes', label: 'Pacientes', icon: Contact, perm: 'patients:read' },
      { path: '/atendimento', label: 'Atendimento', icon: Stethoscope, perm: 'records:read' },
      { path: '/orcamentos', label: 'Orçamentos', icon: FileSignature, perm: 'quotes:read' },
      { path: '/estoque', label: 'Estoque', icon: Boxes, perm: 'inventory:read' },
      { path: '/formularios', label: 'Formulários', icon: ClipboardList, perm: 'forms:manage' },
    ],
  },
  {
    key: 'financeiro',
    label: 'Financeiro',
    icon: Wallet,
    base: '/financeiro',
    pages: [
      { path: '/financeiro', label: 'Resumo', icon: Gauge, perm: 'finance:read', end: true },
      { path: '/financeiro/lancamentos', label: 'Lançamentos', icon: ListChecks, perm: 'finance:read' },
      { path: '/financeiro/caixa', label: 'Caixa', icon: Landmark, perm: 'cash:operate' },
      { path: '/financeiro/cobrancas', label: 'Cobranças', icon: Receipt, perm: 'charges:read' },
      { path: '/financeiro/repasses', label: 'Repasses', icon: HandCoins, perm: 'payouts:manage' },
      { path: '/financeiro/notas', label: 'Notas fiscais', icon: FileText, perm: 'finance:read' },
    ],
  },
  {
    key: 'comercial',
    label: 'Comercial',
    icon: Store,
    base: '/comercial',
    pages: [
      { path: '/comercial', label: 'Funil', icon: Filter, perm: 'commercial:read', end: true },
      { path: '/comercial/campanhas', label: 'Campanhas', icon: Megaphone, perm: 'commercial:read' },
      { path: '/comercial/retornos', label: 'Retornos', icon: RotateCcw, perm: 'commercial:read' },
      { path: '/comercial/pesquisas', label: 'Pesquisas', icon: Smile, perm: 'commercial:read' },
    ],
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    icon: MessageCircle,
    base: '/whatsapp',
    pages: [
      { path: '/whatsapp', label: 'Caixa de entrada', icon: Inbox, perm: 'whatsapp:read', end: true },
      { path: '/whatsapp/conhecimento', label: 'Base de conhecimento', icon: BookOpen, perm: 'whatsapp:read' },
    ],
  },
  {
    key: 'ia',
    label: 'IA',
    icon: Sparkles,
    base: '/ia',
    pages: [
      { path: '/ia', label: 'Aprovações', icon: BadgeCheck, perm: 'ai:approve', end: true },
      { path: '/ia/automacoes', label: 'Automações', icon: Workflow, perm: 'ai:configure' },
      { path: '/ia/autonomia', label: 'Autonomia', icon: SlidersHorizontal, perm: 'ai:configure' },
    ],
  },
  {
    key: 'configuracoes',
    label: 'Ajustes',
    icon: Settings,
    base: '/configuracoes',
    pages: [
      { path: '/configuracoes', label: 'Clínica', icon: Building2, perm: 'settings:manage', end: true },
      { path: '/configuracoes/equipe', label: 'Equipe', icon: Users, perm: 'users:manage' },
      { path: '/configuracoes/profissionais', label: 'Profissionais', icon: Briefcase, perm: 'settings:manage' },
      { path: '/configuracoes/servicos', label: 'Serviços', icon: BarChart3, perm: 'settings:manage' },
      { path: '/configuracoes/pin', label: 'Meu PIN', icon: KeyRound },
      { path: '/configuracoes/auditoria', label: 'Auditoria', icon: ShieldCheck, perm: 'audit:read' },
    ],
  },
]

export function moduleForPath(pathname: string): NavModule {
  const specific = MODULES.filter((m) => m.base !== '/').find((m) => pathname === m.base || pathname.startsWith(`${m.base}/`))
  return specific ?? MODULES[0]
}

export function visiblePages(m: NavModule, can: (p: string) => boolean): NavPage[] {
  return m.pages.filter((p) => !p.perm || can(p.perm))
}

/** Primeira página que o usuário pode ver (para redirecionar após login). */
export function firstAllowedPath(can: (p: string) => boolean): string {
  for (const m of MODULES) {
    const p = visiblePages(m, can)[0]
    if (p) return p.path
  }
  return '/configuracoes/pin'
}
