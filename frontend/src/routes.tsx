import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

type Page = LazyExoticComponent<ComponentType>
const p = (loader: () => Promise<{ default: ComponentType }>): Page => lazy(loader)

export interface AppRoute {
  path: string
  page: Page
  perm?: string
}

/** Rotas do app logado (dentro do AppLayout). */
export const APP_ROUTES: AppRoute[] = [
  // Operacional
  { path: '/', page: p(() => import('@/pages/dashboard/DashboardPage')), perm: 'dashboard:read' },
  { path: '/agenda', page: p(() => import('@/pages/agenda/AgendaPage')), perm: 'agenda:read' },
  { path: '/recepcao', page: p(() => import('@/pages/reception/ReceptionPage')), perm: 'reception:operate' },
  { path: '/lista-de-espera', page: p(() => import('@/pages/waitlist/WaitlistPage')), perm: 'agenda:write' },
  { path: '/pacientes', page: p(() => import('@/pages/patients/PatientsPage')), perm: 'patients:read' },
  { path: '/pacientes/:id', page: p(() => import('@/pages/patients/PatientDetailPage')), perm: 'patients:read' },
  { path: '/atendimento', page: p(() => import('@/pages/clinical/AttendancePage')), perm: 'records:read' },
  { path: '/orcamentos', page: p(() => import('@/pages/quotes/QuotesPage')), perm: 'quotes:read' },
  { path: '/estoque', page: p(() => import('@/pages/inventory/InventoryPage')), perm: 'inventory:read' },
  { path: '/formularios', page: p(() => import('@/pages/forms/FormsPage')), perm: 'forms:manage' },
  // Financeiro
  { path: '/financeiro', page: p(() => import('@/pages/finance/FinanceSummaryPage')), perm: 'finance:read' },
  { path: '/financeiro/lancamentos', page: p(() => import('@/pages/finance/TransactionsPage')), perm: 'finance:read' },
  { path: '/financeiro/caixa', page: p(() => import('@/pages/finance/CashPage')), perm: 'cash:operate' },
  { path: '/financeiro/cobrancas', page: p(() => import('@/pages/finance/ChargesPage')), perm: 'charges:read' },
  { path: '/financeiro/repasses', page: p(() => import('@/pages/finance/PayoutsPage')), perm: 'payouts:manage' },
  { path: '/financeiro/notas', page: p(() => import('@/pages/finance/InvoicesPage')), perm: 'finance:read' },
  // Comercial
  { path: '/comercial', page: p(() => import('@/pages/commercial/FunnelPage')), perm: 'commercial:read' },
  { path: '/comercial/campanhas', page: p(() => import('@/pages/commercial/CampaignsPage')), perm: 'commercial:read' },
  { path: '/comercial/retornos', page: p(() => import('@/pages/commercial/ReturnsPage')), perm: 'commercial:read' },
  { path: '/comercial/pesquisas', page: p(() => import('@/pages/commercial/SurveysPage')), perm: 'commercial:read' },
  // WhatsApp
  { path: '/whatsapp', page: p(() => import('@/pages/whatsapp/InboxPage')), perm: 'whatsapp:read' },
  { path: '/whatsapp/conhecimento', page: p(() => import('@/pages/whatsapp/KnowledgePage')), perm: 'whatsapp:read' },
  // IA
  { path: '/ia', page: p(() => import('@/pages/ai/ApprovalsPage')), perm: 'ai:approve' },
  { path: '/ia/automacoes', page: p(() => import('@/pages/ai/AutomationsPage')), perm: 'ai:configure' },
  { path: '/ia/autonomia', page: p(() => import('@/pages/ai/AutonomyPage')), perm: 'ai:configure' },
  // Configurações
  { path: '/configuracoes', page: p(() => import('@/pages/settings/ClinicSettingsPage')), perm: 'settings:manage' },
  { path: '/configuracoes/equipe', page: p(() => import('@/pages/settings/TeamPage')), perm: 'users:manage' },
  { path: '/configuracoes/profissionais', page: p(() => import('@/pages/settings/ProfessionalsPage')), perm: 'settings:manage' },
  { path: '/configuracoes/servicos', page: p(() => import('@/pages/settings/ServicesPage')), perm: 'settings:manage' },
  { path: '/configuracoes/pin', page: p(() => import('@/pages/settings/PinPage')) },
  { path: '/configuracoes/auditoria', page: p(() => import('@/pages/settings/AuditPage')), perm: 'audit:read' },
]

export const PUBLIC_ROUTES = {
  site: p(() => import('@/pages/site/LandingPage')),
  login: p(() => import('@/pages/auth/LoginPage')),
  signup: p(() => import('@/pages/auth/SignupPage')),
  booking: p(() => import('@/pages/public/BookingPage')),
  form: p(() => import('@/pages/public/PublicFormPage')),
  survey: p(() => import('@/pages/public/PublicSurveyPage')),
  panel: p(() => import('@/pages/panel/CallPanelPage')),
}
