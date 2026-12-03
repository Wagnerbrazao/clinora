import { useState } from 'react'
import { transactionsApi } from '@/api'
import { Button, Modal, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { brl } from '@/lib/format'
import { PAYMENT_METHODS } from '@/lib/labels'
import type { PaymentMethod, Transaction } from '@/types'

export function PayModal({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
  const [method, setMethod] = useState<PaymentMethod>('PIX')
  const pay = useAction(() => transactionsApi.pay(tx!.id, method), {
    success: 'Lançamento baixado como pago',
    invalidate: [['transactions'], ['finance']],
    onSuccess: onClose,
  })
  if (!tx) return null
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Registrar pagamento"
      subtitle={`${tx.description} · ${brl(tx.amount_cents)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button loading={pay.isPending} onClick={() => pay.mutate()}>Confirmar pagamento</Button>
        </>
      }
    >
      <Select
        label="Forma de pagamento"
        value={method}
        onChange={(e) => setMethod(e.target.value as PaymentMethod)}
        options={Object.entries(PAYMENT_METHODS).map(([value, label]) => ({ value, label }))}
      />
    </Modal>
  )
}
