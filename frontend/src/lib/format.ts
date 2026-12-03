/** Formatação pt-BR: dinheiro em centavos, datas e telefone. */

const brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numFmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Dia da semana no padrão do backend: 0 = segunda … 6 = domingo. */
export const weekdayMon0 = (d: Date) => (d.getDay() + 6) % 7

export function brl(cents: number | null | undefined): string {
  return brlFmt.format((cents ?? 0) / 100)
}

/** Só o número, sem "R$" (para KPIs com prefixo estilizado). */
export function money(cents: number | null | undefined): string {
  return numFmt.format((cents ?? 0) / 100)
}

/** "150,50" / "150.5" / "R$ 1.200,00" → centavos. */
export function parseMoney(value: string): number {
  const clean = value.replace(/[^\d,.-]/g, '')
  if (!clean) return 0
  const normalized = clean.includes(',') ? clean.replace(/\./g, '').replace(',', '.') : clean
  const n = Number.parseFloat(normalized)
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}

export function centsToInput(cents: number | null | undefined): string {
  return cents ? numFmt.format(cents / 100) : ''
}

export function usd(microUsd: number): string {
  const v = microUsd / 1_000_000
  return `US$ ${v < 0.01 && v > 0 ? v.toFixed(4) : v.toFixed(2)}`
}

/** Aceita "YYYY-MM-DD" (data local) ou ISO completo. */
export function toDate(value: string | Date): Date {
  if (value instanceof Date) return value
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(value)
}

export function date(value: string | Date | null | undefined): string {
  if (!value) return '—'
  return toDate(value).toLocaleDateString('pt-BR')
}

export function dateLong(value: string | Date | null | undefined): string {
  if (!value) return '—'
  return toDate(value).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function dateShort(value: string | Date | null | undefined): string {
  if (!value) return '—'
  return toDate(value).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')
}

export function time(value: string | Date | null | undefined): string {
  if (!value) return '—'
  return toDate(value).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function dateTime(value: string | Date | null | undefined): string {
  if (!value) return '—'
  return `${date(value)} às ${time(value)}`
}

export function monthLabel(value: string | Date): string {
  const s = toDate(value).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function relative(value: string | Date | null | undefined): string {
  if (!value) return '—'
  const diff = (Date.now() - toDate(value).getTime()) / 1000
  if (diff < 60) return 'agora'
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} h`
  if (diff < 86400 * 7) return `há ${Math.floor(diff / 86400)} d`
  return date(value)
}

/** YYYY-MM-DD em horário local. */
export function isoDay(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Primeiro dia (a partir de `from`) em que a clínica atende. */
export function firstOpenDay(from: string, workingDays?: number[]): string {
  if (!workingDays?.length) return from
  let d = new Date(`${from}T12:00:00`)
  for (let i = 0; i < 7 && !workingDays.includes(weekdayMon0(d)); i++) d = addDays(d, 1)
  return isoDay(d)
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const dow = (r.getDay() + 6) % 7 // segunda = 0
  return addDays(r, -dow)
}

export function phone(value: string | null | undefined): string {
  const d = (value ?? '').replace(/\D/g, '')
  const local = d.length > 11 && d.startsWith('55') ? d.slice(2) : d
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`
  return value || '—'
}

/** Máscara progressiva para digitação: guarda só dígitos, mostra (11) 99999-9999. */
export function maskPhone(value: string | null | undefined): string {
  const d = (value ?? '').replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function cpf(value: string | null | undefined): string {
  const d = (value ?? '').replace(/\D/g, '')
  if (d.length !== 11) return value || '—'
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return ((parts[0][0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

export function age(birth: string | null | undefined): number | null {
  if (!birth) return null
  const b = toDate(birth)
  const now = new Date()
  let a = now.getFullYear() - b.getFullYear()
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--
  return a
}

export function pct(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : `${value}%`
}

/**
 * "YYYY-MM-01" → "YYYY-MM-15T12:00:00-03:00" (com o fuso local).
 * O backend faz datetime.fromisoformat(month) e depois localtime(): uma data sem fuso gera erro 500.
 */
export function monthParam(month?: string): string | undefined {
  if (!month) return undefined
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1, 15, 12)
  const off = -d.getTimezoneOffset()
  const sign = off >= 0 ? '+' : '-'
  const p = (n: number) => String(Math.floor(Math.abs(n))).padStart(2, '0')
  return `${y}-${p(m)}-15T12:00:00${sign}${p(off / 60)}:${p(off % 60)}`
}
