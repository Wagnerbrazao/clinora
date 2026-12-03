import { useState } from 'react'
import { inventoryApi } from '@/api'
import { Button, Input, Modal, MoneyInput } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import type { InventoryItem } from '@/types'

export function ItemFormModal({ item, onClose }: { item: InventoryItem | null; onClose: () => void }) {
  const [f, setF] = useState({
    name: item?.name ?? '',
    sku: item?.sku ?? '',
    unit: item?.unit ?? 'un',
    min_quantity: item?.min_quantity ?? 0,
    cost_cents: item?.cost_cents ?? 0,
    batch: item?.batch ?? '',
    expires_at: item?.expires_at ?? '',
  })
  const save = useAction(
    () => {
      const data = { ...f, expires_at: f.expires_at || null }
      return item ? inventoryApi.update(item.id, data) : inventoryApi.create(data)
    },
    { success: item ? 'Item atualizado' : 'Item cadastrado', invalidate: [['inventory']], onSuccess: onClose },
  )
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }))
  return (
    <Modal
      open
      onClose={onClose}
      title={item ? 'Editar item' : 'Novo item'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button loading={save.isPending} disabled={f.name.trim().length < 2} onClick={() => save.mutate()}>
            Salvar
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Nome" value={f.name} onChange={set('name')} wrapperClassName="sm:col-span-2" />
        <Input label="SKU / código" value={f.sku} onChange={set('sku')} />
        <Input label="Unidade" placeholder="un, ml, cx" value={f.unit} onChange={set('unit')} />
        <Input label="Estoque mínimo" type="number" value={f.min_quantity} onChange={(e) => setF((s) => ({ ...s, min_quantity: Number(e.target.value) }))} />
        <MoneyInput label="Custo unitário" value={f.cost_cents} onChange={(c) => setF((s) => ({ ...s, cost_cents: c }))} />
        <Input label="Lote" value={f.batch} onChange={set('batch')} />
        <Input label="Validade" type="date" value={f.expires_at} onChange={set('expires_at')} />
      </div>
      {!item && <p className="mt-3 text-xs text-slate-400">A quantidade inicial é lançada como movimento de entrada depois do cadastro.</p>}
    </Modal>
  )
}
