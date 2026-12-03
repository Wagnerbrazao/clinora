import { useState } from 'react'
import { chargesApi } from '@/api'
import { PatientPicker, type PickedPatient } from '@/components/patients/PatientPicker'
import { Button, Input, Modal, MoneyInput, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { addDays, isoDay } from '@/lib/format'
import { PAYMENT_METHODS } from '@/lib/labels'
import type { Charge, PaymentMethod } from '@/types'

const METHODS: PaymentMethod[] = ['PIX', 'BOLETO', 'LINK', 'CARD']

export function ChargeModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (c: Charge) => void }) {
  return open ? <ChargeForm onClose={onClose} onCreated={onCreated} /> : null
}

function ChargeForm({ onClose, onCreated }: { onClose: () => void; onCreated: (c: Charge) => void }) {
  const [patient, setPatient] = useState<PickedPatient | null>(null)
  const [amount, setAmount] = useState(0)
  const [method, setMethod] = useState<PaymentMethod>('PIX')
  const [description, setDescription] = useState('')
  const [due, setDue] = useState(() => isoDay(addDays(new Date(), 3)))
  const [installments, setInstallments] = useState(1)
  const create = useAction(chargesApi.create, {
    success: 'Cobrança criada',
    invalidate: [['charges'], ['transactions'], ['finance']],
    onSuccess: (c) => { onCreated(c); onClose() },
  })
  return (
    <Modal
      open
      onClose={onClose}
      title="Nova cobrança"
      subtitle="Gera Pix, boleto ou link de pagamento pelo gateway"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button
            loading={create.isPending}
            disabled={!patient || amount < 100 || !description.trim()}
            onClick={() => create.mutate({ patient: patient!.id, amount_cents: amount, method, description, due_date: due, installments })}
          >
            Gerar cobrança
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <PatientPicker value={patient} onChange={setPatient} />
        <Input label="Descrição" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Pacote de limpeza de pele" />
        <div className="grid gap-3 sm:grid-cols-2">
          <MoneyInput label="Valor (mín. R$ 1,00)" value={amount} onChange={setAmount} />
          <Select label="Forma" value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} options={METHODS.map((m) => ({ value: m, label: PAYMENT_METHODS[m] }))} />
          <Input label="Vencimento" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          <Select
            label="Parcelas"
            value={installments}
            disabled={method !== 'CARD' && method !== 'LINK'}
            onChange={(e) => setInstallments(Number(e.target.value))}
            options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: i === 0 ? 'À vista' : `${i + 1}x` }))}
          />
        </div>
      </div>
    </Modal>
  )
}
