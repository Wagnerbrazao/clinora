import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { inventoryApi } from '@/api'
import { Badge, Button, Input, Modal, Segmented } from '@/components/ui'
import { useAction } from '@/hooks/useAction'
import { useAuth } from '@/hooks/useAuth'
import { dateTime } from '@/lib/format'
import type { InventoryItem, MovementType } from '@/types'

const TYPE_LABEL: Record<MovementType, { label: string; tone: 'green' | 'red' | 'gray' }> = {
  IN: { label: 'Entrada', tone: 'green' },
  OUT: { label: 'Saída', tone: 'red' },
  ADJUST: { label: 'Ajuste', tone: 'gray' },
}

/** Movimentar estoque (entrada/saída/ajuste) + histórico. */
export function MovementModal({ item, onClose }: { item: InventoryItem; onClose: () => void }) {
  const { can } = useAuth()
  const [type, setType] = useState<MovementType>('IN')
  const [quantity, setQuantity] = useState('')
  const [reason, setReason] = useState('')
  const { data: history = [] } = useQuery({ queryKey: ['inventory', item.id, 'movements'], queryFn: () => inventoryApi.movements(item.id) })
  const move = useAction(() => inventoryApi.move(item.id, type, Number(quantity), reason), {
    success: 'Estoque atualizado',
    invalidate: [['inventory']],
    onSuccess: () => {
      setQuantity('')
      setReason('')
    },
  })
  const qty = Number(quantity)
  const valid = quantity !== '' && (type === 'ADJUST' ? qty >= 0 : qty > 0)

  return (
    <Modal open onClose={onClose} title={item.name} subtitle={`Estoque atual: ${item.quantity} ${item.unit} · mínimo ${item.min_quantity}`} size="lg">
      {can('inventory:write') && (
        <form
          className="mb-6 space-y-3 rounded-2xl border border-slate-200 p-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) move.mutate()
          }}
        >
          <Segmented
            value={type}
            onChange={setType}
            items={[
              { key: 'IN', label: 'Entrada' },
              { key: 'OUT', label: 'Saída' },
              { key: 'ADJUST', label: 'Ajuste (contagem)' },
            ]}
          />
          <div className="grid gap-3 sm:grid-cols-[140px_1fr_auto] sm:items-end">
            <Input label={type === 'ADJUST' ? 'Quantidade contada' : 'Quantidade'} type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            <Input label="Motivo" placeholder="Compra, uso em procedimento, inventário…" value={reason} onChange={(e) => setReason(e.target.value)} />
            <Button type="submit" loading={move.isPending} disabled={!valid}>
              Lançar
            </Button>
          </div>
        </form>
      )}
      <p className="mb-2 text-xs font-medium text-slate-500">Movimentações</p>
      {history.length === 0 ? (
        <p className="py-4 text-sm text-slate-400">Nenhuma movimentação.</p>
      ) : (
        <div className="scrollbar-thin max-h-72 divide-y divide-slate-100 overflow-y-auto">
          {history.map((m) => (
            <div key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
              <Badge tone={TYPE_LABEL[m.type].tone}>{TYPE_LABEL[m.type].label}</Badge>
              <span className="font-medium tabular-nums">
                {m.type === 'OUT' ? '−' : m.type === 'IN' ? '+' : '='}
                {m.quantity}
              </span>
              <span className="flex-1 truncate text-slate-500">{m.reason || '—'}</span>
              <span className="text-xs text-slate-400">{dateTime(m.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}
