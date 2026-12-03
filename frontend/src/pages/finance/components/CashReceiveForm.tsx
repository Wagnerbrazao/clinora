import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { appointmentsApi, cashApi } from '@/api'
import { Button, Card, CardHeader, MoneyInput, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { addDays, brl, isoDay, time } from '@/lib/format'
import { PAYMENT_METHODS } from '@/lib/labels'
import type { PaymentMethod } from '@/types'

/** Receber pagamento de uma consulta de hoje. */
export function CashReceiveForm() {
  const [today] = useState(() => new Date())
  const { data: appts = [] } = useQuery({
    queryKey: ['appointments', 'cash-today'],
    queryFn: () => appointmentsApi.list({ from: isoDay(today), to: isoDay(addDays(today, 1)) }),
  })
  const options = appts.filter((a) => a.status !== 'CANCELED' && a.price_cents > 0)
  const [apptId, setApptId] = useState<number | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('PIX')
  const [amount, setAmount] = useState(0)
  const receive = useAction(() => cashApi.receive(apptId!, method, amount || undefined), {
    success: 'Pagamento recebido',
    invalidate: [['cash'], ['transactions'], ['finance'], ['dashboard']],
    onSuccess: () => { setApptId(null); setAmount(0) },
  })

  return (
    <Card>
      <CardHeader title="Receber consulta" subtitle="Consultas de hoje com valor" />
      <div className="space-y-3 px-5 pb-5">
        <Select
          label="Consulta"
          placeholder="Selecione a consulta"
          value={apptId ?? ''}
          onChange={(e) => {
            const id = e.target.value ? Number(e.target.value) : null
            setApptId(id)
            setAmount(options.find((a) => a.id === id)?.price_cents ?? 0)
          }}
          options={options.map((a) => ({ value: a.id, label: `${time(a.starts_at)} · ${a.patient_name} · ${a.service_name ?? 'Consulta'} · ${brl(a.price_cents)}` }))}
        />
        <div className="grid grid-cols-2 gap-3">
          <MoneyInput label="Valor" value={amount} onChange={setAmount} />
          <Select
            label="Forma"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
            options={(['PIX', 'CARD', 'CASH', 'TRANSFER'] as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_METHODS[m] }))}
          />
        </div>
        <Button className="w-full" disabled={!apptId || amount <= 0} loading={receive.isPending} onClick={() => receive.mutate()}>
          Receber pagamento
        </Button>
        {!options.length && <p className="text-xs text-slate-400">Nenhuma consulta com valor hoje.</p>}
      </div>
    </Card>
  )
}
