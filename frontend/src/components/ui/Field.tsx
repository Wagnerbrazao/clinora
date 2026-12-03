import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { useId } from 'react'
import { cn } from '@/lib/cn'

export const controlClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-400 focus:ring-4 focus:ring-brand-500/10 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500'

interface FieldProps {
  label?: ReactNode
  hint?: ReactNode
  className?: string
  children: (id: string) => ReactNode
}

export function Field({ label, hint, className, children }: FieldProps) {
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-slate-600">
          {label}
        </label>
      )}
      {children(id)}
      {hint && <p className="text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label?: ReactNode; hint?: ReactNode; wrapperClassName?: string; leading?: ReactNode }

export function Input({ label, hint, wrapperClassName, className, leading, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} className={wrapperClassName}>
      {(id) =>
        leading ? (
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">{leading}</span>
            <input id={id} className={cn(controlClass, 'h-10 pl-9', className)} {...rest} />
          </div>
        ) : (
          <input id={id} className={cn(controlClass, 'h-10', className)} {...rest} />
        )
      }
    </Field>
  )
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: ReactNode; hint?: ReactNode; wrapperClassName?: string }

export function Textarea({ label, hint, wrapperClassName, className, rows = 3, ...rest }: TextareaProps) {
  return (
    <Field label={label} hint={hint} className={wrapperClassName}>
      {(id) => <textarea id={id} rows={rows} className={cn(controlClass, 'py-2.5 leading-relaxed', className)} {...rest} />}
    </Field>
  )
}

export interface Option {
  value: string | number
  label: string
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: ReactNode
  hint?: ReactNode
  wrapperClassName?: string
  options: Option[]
  placeholder?: string
}

export function Select({ label, hint, wrapperClassName, className, options, placeholder, ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} className={wrapperClassName}>
      {(id) => (
        <select id={id} className={cn(controlClass, 'h-10 pr-8', className)} {...rest}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  )
}
