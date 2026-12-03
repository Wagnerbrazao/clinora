import { useState } from 'react'
import { centsToInput, parseMoney } from '@/lib/format'
import { Input } from './Field'

interface Props {
  label?: string
  value: number
  onChange: (cents: number) => void
  wrapperClassName?: string
  disabled?: boolean
  autoFocus?: boolean
}

/** Campo de valor em reais; o estado externo é sempre em centavos. */
export function MoneyInput({ label, value, onChange, wrapperClassName, disabled, autoFocus }: Props) {
  const [text, setText] = useState(() => centsToInput(value))
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    if (parseMoney(text) !== value) setText(centsToInput(value))
  }
  return (
    <Input
      label={label}
      inputMode="decimal"
      placeholder="0,00"
      leading={<span className="text-xs font-medium">R$</span>}
      value={text}
      disabled={disabled}
      autoFocus={autoFocus}
      wrapperClassName={wrapperClassName}
      onChange={(e) => {
        setText(e.target.value)
        const cents = parseMoney(e.target.value)
        setLastValue(cents)
        onChange(cents)
      }}
      onBlur={() => setText(centsToInput(value))}
    />
  )
}
