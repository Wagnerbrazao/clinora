/** Store global de toasts (pode ser usado fora do React). */
export type ToastKind = 'success' | 'error' | 'info'
export interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

let items: ToastItem[] = []
let seq = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function push(kind: ToastKind, message: string) {
  const id = ++seq
  items = [...items, { id, kind, message }].slice(-4)
  emit()
  setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 3500)
}

export function dismiss(id: number) {
  items = items.filter((t) => t.id !== id)
  emit()
}

/** Toasts globais: podem ser chamados de qualquer lugar (inclusive fora do React). */
export const toast = {
  success: (m: string) => push('success', m),
  error: (m: string) => push('error', m),
  info: (m: string) => push('info', m),
}

export function getToasts() {
  return items
}

export function subscribeToasts(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
