import type {
  CashCloseResult, CashSession, CashState, Charge, ChargeInput, FinanceSummary, Invoice, PaymentMethod, Payout,
  PayoutPreviewRow, Transaction, TransactionInput,
} from '@/types'
import { monthParam } from '@/lib/format'
import { http } from './client'

export const financeApi = {
  summary: (month?: string) => http.get<FinanceSummary>('/finance/summary', { month: monthParam(month) }),
}

export const transactionsApi = {
  list: (params?: { type?: string; status?: string; due_date__gte?: string; due_date__lte?: string; search?: string; patient?: number }) =>
    http.get<Transaction[]>('/transactions', params),
  create: (data: TransactionInput) => http.post<Transaction>('/transactions', data),
  update: (id: number, data: Partial<TransactionInput>) => http.patch<Transaction>(`/transactions/${id}`, data),
  pay: (id: number, method: PaymentMethod) => http.post<Transaction>(`/transactions/${id}/pay`, { method }),
  cancel: (id: number) => http.post<Transaction>(`/transactions/${id}/cancel`),
  invoice: (id: number) => http.post<Invoice>(`/transactions/${id}/invoice`),
}

export const cashApi = {
  current: () => http.get<CashState | null>('/finance/cash'),
  open: (opening_cents: number, pin: string) => http.post<CashSession>('/finance/cash', { action: 'open', opening_cents, pin }),
  close: (closing_cents: number, pin: string) => http.post<CashCloseResult>('/finance/cash', { action: 'close', closing_cents, pin }),
  receive: (appointment: number, method: PaymentMethod, amount_cents?: number) =>
    http.post<Transaction>('/finance/cash', { action: 'receive', appointment, method, amount_cents }),
}

export const chargesApi = {
  list: (params?: { status?: string; patient?: number; method?: string }) => http.get<Charge[]>('/charges', params),
  create: (data: ChargeInput) => http.post<Charge>('/charges', data),
  paid: (id: number) => http.post<Charge>(`/charges/${id}/paid`),
  cancel: (id: number) => http.post<Charge>(`/charges/${id}/cancel`),
}

export const payoutsApi = {
  list: () => http.get<Payout[]>('/payouts'),
  preview: (from: string, to: string) => http.get<PayoutPreviewRow[]>('/payouts/preview', { from, to }),
  create: (professional: number, from: string, to: string) => http.post<Payout>('/payouts', { professional, from, to }),
  pay: (id: number) => http.post<Payout>(`/payouts/${id}/pay`),
}

export const invoicesApi = {
  list: () => http.get<Invoice[]>('/invoices'),
}
