import { useState } from 'react'
import { transactionsApi } from '@/api'
import { Button, Input, Modal, MoneyInput, Segmented, Select } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useProfessionals } from '@/hooks/useLookups'
import { isoDay } from '@/lib/format'
import { PAYMENT_METHODS } from '@/lib/labels'
import type { PaymentMethod, Transaction } from '@/types'

const CATEGORIES = {
  INCOME: ['Consultas', 'Procedimentos', 'Pacotes', 'Outros'],
  EXPENSE: ['Aluguel', 'Folha de pagamento', 'Materiais', 'Marketing', 'Impostos', 'Repasses', 'Serviços', 'Outros'],
}

export function TransactionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <TransactionForm onClose={onClose} /> : null
}

function TransactionForm({ onClose }: { onClose: () => void }) {
  const { data: professionals = [] } = useProfessionals()
  const [type, setType] = useState<Transaction['type']>('INCOME')
  const [category, setCategory] = useState('Consultas')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState(0)
  const [due, setDue] = useState(isoDay())
  const [method, setMethod] = useState<PaymentMethod | ''>('')
  const [professional, setProfessional] = useState<number | null>(null)

  const save = useAction(transactionsApi.create, { success: 'Lançamento criado', invalidate: [['transactions'], ['finance']], onSuccess: onClose })

  return (
    <Modal
      open
      onClose={onClose}
      title="Novo lançamento"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancelar</Button>
          <Button
            loading={save.isPending}
            disabled={!description.trim() || amount <= 0 || !category}
            onClick={() => save.mutate({ type, category, description, amount_cents: amount, due_date: due, method, professional })}
          >
            Salvar
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Segmented
          value={type}
          onChange={(t) => { setType(t); setCategory(CATEGORIES[t][0]) }}
          items={[{ key: 'INCOME', label: 'Entrada' }, { key: 'EXPENSE', label: 'Saída' }]}
        />
        <Input label="Descrição" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex.: Aluguel de dezembro" autoFocus />
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Categoria" value={category} onChange={(e) => setCategory(e.target.value)} options={CATEGORIES[type].map((c) => ({ value: c, label: c }))} />
          <MoneyInput label="Valor" value={amount} onChange={setAmount} />
          <Input label="Vencimento" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          <Select
            label="Forma de pagamento"
            placeholder="A definir"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod | '')}
            options={Object.entries(PAYMENT_METHODS).map(([value, label]) => ({ value, label }))}
          />
        </div>
        <Select
          label="Profissional (opcional)"
          placeholder="Nenhum"
          value={professional ?? ''}
          onChange={(e) => setProfessional(e.target.value ? Number(e.target.value) : null)}
          options={professionals.map((p) => ({ value: p.id, label: p.name }))}
        />
      </div>
    </Modal>
  )
}
