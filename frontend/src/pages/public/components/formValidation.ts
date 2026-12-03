import type { FormField } from '@/types'

export function isFilled(field: FormField, value: unknown): boolean {
  if (field.type === 'consent') return value === true
  if (field.type === 'yesno') return typeof value === 'boolean'
  return typeof value === 'string' && value.trim().length > 0
}
