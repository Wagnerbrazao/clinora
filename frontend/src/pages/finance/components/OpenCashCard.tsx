import { Landmark } from 'lucide-react'
import { useState } from 'react'
import { cashApi } from '@/api'
import { Button, Card, MoneyInput, PinModal } from '@/components/ui'
import { useAction } from '@/hooks/useAction'

export function OpenCashCard() {
  const [amount, setAmount] = useState(0)
  const [pinOpen, setPinOpen] = useState(false)
  const open = useAction((pin: string) => cashApi.open(amount, pin), {
    success: 'Caixa aberto',
    invalidate: [['cash']],
    onSuccess: () => setPinOpen(false),
  })
  return (
    <Card className="mx-auto max-w-md p-8 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Landmark className="size-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">O caixa está fechado</h2>
      <p className="mt-1 text-sm text-slate-500">Informe o valor em dinheiro na gaveta para abrir o caixa do dia.</p>
      <div className="mt-6 text-left">
        <MoneyInput label="Valor de abertura (troco)" value={amount} onChange={setAmount} />
      </div>
      <Button className="mt-4 w-full" onClick={() => setPinOpen(true)}>Abrir caixa</Button>
      <PinModal
        open={pinOpen}
        loading={open.isPending}
        description="A abertura do caixa fica registrada na auditoria."
        onClose={() => setPinOpen(false)}
        onConfirm={(pin) => open.mutate(pin)}
      />
    </Card>
  )
}
