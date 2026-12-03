import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { quotesApi } from '@/api'
import { PatientPicker, type PickedPatient } from '@/components/patients/PatientPicker'
import { Button, Input, Modal, MoneyInput, Select, Textarea } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useServices } from '@/hooks/useLookups'
import { brl } from '@/lib/format'
import type { QuoteItem } from '@/types'

const emptyItem = (): QuoteItem => ({ service: null, description: '', quantity: 1, unit_cents: 0 })

export function QuoteFormModal({ onClose }: { onClose: () => void }) {
  const { data: services = [] } = useServices()
  const [patient, setPatient] = useState<PickedPatient | null>(null)
  const [items, setItems] = useState<QuoteItem[]>([emptyItem()])
  const [discount, setDiscount] = useState(0)
  const [validUntil, setValidUntil] = useState('')
  const [notes, setNotes] = useState('')
  const create = useAction(quotesApi.create, { success: 'Orçamento criado', invalidate: [['quotes']], onSuccess: onClose })

  const setItem = (i: number, patch: Partial<QuoteItem>) => setItems((list) => list.map((it, idx) => (idx === i ? { ...it, ...patch } : it)))
  const subtotal = items.reduce((s, i) => s + i.quantity * i.unit_cents, 0)
  const valid = patient && items.length > 0 && items.every((i) => i.description.trim() && i.quantity > 0)

  return (
    <Modal
      open
      onClose={onClose}
      title="Novo orçamento"
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!valid}
            loading={create.isPending}
            onClick={() => patient && create.mutate({ patient: patient.id, items, discount_cents: discount, valid_until: validUntil || null, notes })}
          >
            Criar orçamento
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <PatientPicker value={patient} onChange={setPatient} />
        <div>
          <p className="mb-2 text-xs font-medium text-slate-600">Itens</p>
          <div className="space-y-2">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-[1.2fr_1.5fr_70px_130px_auto] items-end gap-2">
                <Select
                  placeholder="Item livre"
                  value={it.service ?? ''}
                  onChange={(e) => {
                    const s = services.find((x) => x.id === Number(e.target.value))
                    setItem(i, s ? { service: s.id, description: s.name, unit_cents: s.price_cents } : { service: null })
                  }}
                  options={services.filter((s) => s.active).map((s) => ({ value: s.id, label: s.name }))}
                />
                <Input placeholder="Descrição" value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} />
                <Input type="number" min={1} value={it.quantity} onChange={(e) => setItem(i, { quantity: Math.max(1, Number(e.target.value)) })} />
                <MoneyInput value={it.unit_cents} onChange={(c) => setItem(i, { unit_cents: c })} />
                <button
                  type="button"
                  className="mb-2 rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-500 disabled:opacity-30"
                  disabled={items.length === 1}
                  onClick={() => setItems((l) => l.filter((_, idx) => idx !== i))}
                  aria-label="Remover item"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
          <Button size="sm" variant="ghost" className="mt-2" icon={<Plus className="size-3.5" />} onClick={() => setItems((l) => [...l, emptyItem()])}>
            Adicionar item
          </Button>
          <p className="mt-1 text-xs text-slate-400">Itens com quantidade maior que 1 viram pacotes de sessões quando o orçamento é aprovado.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <MoneyInput label="Desconto" value={discount} onChange={setDiscount} />
          <Input label="Válido até" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
          <div className="flex flex-col justify-end rounded-xl bg-slate-50 px-4 py-2 text-right">
            <span className="text-xs text-slate-500">Total</span>
            <span className="text-lg font-semibold tabular-nums">{brl(Math.max(subtotal - discount, 0))}</span>
          </div>
        </div>
        <Textarea label="Observações" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
    </Modal>
  )
}
