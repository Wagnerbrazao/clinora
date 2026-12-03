import { useState } from 'react'
import { cashApi } from '@/api'
import { Button, Modal, MoneyInput, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { PAYMENT_METHODS } from '@/lib/labels'
import type { Appointment, PaymentMethod } from '@/types'

/** Recebimento de uma consulta no caixa aberto. */
export function ReceiveModal({ appt, onClose }: { appt: Appointment | null; onClose: () => void }) {
  if (!appt) return null
  return <ReceiveForm key={appt.id} appt={appt} onClose={onClose} />
}

function ReceiveForm({ appt, onClose }: { appt: Appointment; onClose: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>('PIX')
  const [amount, setAmount] = useState(appt.price_cents)
  const mut = useAction(() => cashApi.receive(appt.id, method, amount), {
    success: 'Pagamento recebido no caixa',
    invalidate: [['cash'], ['transactions'], ['finance'], ['dashboard']],
    onSuccess: onClose,
  })
  return (
    <Modal
      open
      onClose={onClose}
      title="Receber no caixa"
      subtitle={`${appt.patient_name} · ${appt.service_name ?? 'Consulta'}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => mut.mutate()} loading={mut.isPending} disabled={amount <= 0}>
            Receber
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <MoneyInput label="Valor" value={amount} onChange={setAmount} />
        <Select
          label="Forma de pagamento"
          value={method}
          onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          options={(['PIX', 'CARD', 'CASH', 'TRANSFER'] as PaymentMethod[]).map((m) => ({ value: m, label: PAYMENT_METHODS[m] }))}
        />
      </div>
    </Modal>
  )
}
