export type PaymentMethod = 'PIX' | 'BOLETO' | 'CARD' | 'CASH' | 'LINK' | 'TRANSFER'

export interface Transaction {
  id: number
  type: 'INCOME' | 'EXPENSE'
  status: 'PENDING' | 'PAID' | 'CANCELED'
  category: string
  description: string
  amount_cents: number
  method: PaymentMethod | ''
  due_date: string
  paid_at: string | null
  patient: number | null
  patient_name: string | null
  professional: number | null
  professional_name: string | null
  appointment: number | null
  invoice_number: string | null
  created_at: string
}

export type TransactionInput = Pick<Transaction, 'type' | 'category' | 'description' | 'amount_cents' | 'due_date'> &
  Partial<Pick<Transaction, 'method' | 'patient' | 'professional'>>

export type ChargeStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELED'

export interface Charge {
  id: number
  patient: number
  patient_name: string
  appointment: number | null
  amount_cents: number
  method: PaymentMethod
  status: ChargeStatus
  status_label: string
  description: string
  due_date: string
  paid_at: string | null
  installments: number
  gateway: string
  pix_code: string
  boleto_url: string
  payment_url: string
  reminders_sent: number
  created_at: string
}

export interface ChargeInput {
  patient: number
  amount_cents: number
  method: PaymentMethod
  description: string
  due_date?: string
  appointment?: number | null
  installments?: number
}

export interface CashSession {
  id: number
  opened_by_name: string
  opening_cents: number
  closing_cents: number | null
  status: 'OPEN' | 'CLOSED'
  created_at: string
  closed_at: string | null
}

export interface CashState {
  session: CashSession
  transactions: Transaction[]
  by_method: Record<string, number>
  expected_cash: number
}

export interface CashCloseResult {
  id: number
  expected_cash: number
  closing_cents: number
  difference: number
}

export interface Payout {
  id: number
  professional: number
  professional_name: string
  period_start: string
  period_end: string
  gross_cents: number
  percent: number
  amount_cents: number
  status: 'PENDING' | 'PAID'
  paid_at: string | null
  created_at: string
}

export interface PayoutPreviewRow {
  professional: number
  name: string
  appointments: number
  gross_cents: number
  percent: number
  amount_cents: number
}

export interface Invoice {
  id: number
  patient_name: string | null
  transaction: number | null
  amount_cents: number
  description: string
  status: 'PENDING' | 'ISSUED' | 'ERROR' | 'CANCELED'
  number: string
  provider: string
  issued_at: string | null
  error: string
  created_at: string
}

export interface FinanceSummary {
  month: string
  balance: number
  income_paid: number
  income_forecast: number
  income_progress: number
  expense_paid: number
  expense_forecast: number
  expense_ratio: number
  overdue: number
  by_category: Record<string, number>
  by_professional: Record<string, number>
  daily: { day: number; income: number; expense: number }[]
  last_movement: {
    description: string
    patient: string | null
    amount_cents: number
    type: 'INCOME' | 'EXPENSE'
    paid_at: string
  } | null
}
