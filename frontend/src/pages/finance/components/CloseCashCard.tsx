import { useState } from 'react'
import { cashApi } from '@/api'
import { Button, Card, CardHeader, Modal, MoneyInput, PinModal } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { brl } from '@/lib/format'
import type { CashCloseResult } from '@/types'

export function CloseCashCard({ expected }: { expected: number }) {
  const [amount, setAmount] = useState(expected)
  const [pinOpen, setPinOpen] = useState(false)
  const [result, setResult] = useState<CashCloseResult | null>(null)
  const close = useAction((pin: string) => cashApi.close(amount, pin), {
    success: 'Caixa fechado',
    invalidate: [['cash']],
    onSuccess: (r) => { setPinOpen(false); setResult(r) },
  })
  return (
    <Card>
      <CardHeader title="Fechar caixa" subtitle={`Esperado em dinheiro: ${brl(expected)}`} />
      <div className="space-y-3 px-5 pb-5">
        <MoneyInput label="Valor contado na gaveta" value={amount} onChange={setAmount} />
        <Button variant="secondary" className="w-full" onClick={() => setPinOpen(true)}>Fechar caixa</Button>
      </div>
      <PinModal open={pinOpen} loading={close.isPending} onClose={() => setPinOpen(false)} onConfirm={(pin) => close.mutate(pin)} />
      <Modal open={!!result} onClose={() => setResult(null)} title="Caixa fechado" size="sm" footer={<Button onClick={() => setResult(null)}>OK</Button>}>
        {result && (
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Esperado</dt><dd className="font-medium">{brl(result.expected_cash)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Contado</dt><dd className="font-medium">{brl(result.closing_cents)}</dd></div>
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="text-slate-500">Diferença</dt>
              <dd className={result.difference === 0 ? 'font-semibold text-emerald-600' : 'font-semibold text-red-600'}>
                {result.difference > 0 ? '+' : ''}{brl(result.difference)}
              </dd>
            </div>
          </dl>
        )}
      </Modal>
    </Card>
  )
}
