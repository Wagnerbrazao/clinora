import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeftRight, Boxes, Pencil, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { inventoryApi } from '@/api'
import { Badge, Button, Card, EmptyState, IconButton, Input, Kpi, Money, PageHeader, PageLoader, Segmented, Table, type Column } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { useDebounce } from '@/hooks/useDebounce'
import { brl, date, toDate } from '@/lib/format'
import type { InventoryItem } from '@/types'
import { ItemFormModal } from './components/ItemFormModal'
import { MovementModal } from './components/MovementModal'

export default function InventoryPage() {
  const { can } = useAuth()
  const [filter, setFilter] = useState<'all' | 'low'>('all')
  const [term, setTerm] = useState('')
  const search = useDebounce(term.trim(), 250)
  const [editing, setEditing] = useState<InventoryItem | null | undefined>(undefined)
  const [moving, setMoving] = useState<InventoryItem | null>(null)
  const { data = [], isLoading } = useQuery({
    queryKey: ['inventory', { filter, search }],
    queryFn: () => inventoryApi.list({ low: filter === 'low' ? '1' : undefined, search: search || undefined }),
  })
  const { data: all = [] } = useQuery({ queryKey: ['inventory', 'all'], queryFn: () => inventoryApi.list() })
  const [now] = useState(() => Date.now())
  const low = all.filter((i) => i.low_stock).length
  const value = all.reduce((s, i) => s + Math.max(i.quantity, 0) * i.cost_cents, 0)
  const soon = all.filter((i) => i.expires_at && toDate(i.expires_at).getTime() - now < 30 * 86400_000).length
  const movingItem = moving ? (data.find((i) => i.id === moving.id) ?? moving) : null

  const columns: Column<InventoryItem>[] = [
    {
      key: 'name',
      header: 'Item',
      render: (i) => (
        <div>
          <p className="font-medium text-slate-900">{i.name}</p>
          <p className="text-xs text-slate-400">{[i.sku, i.batch && `Lote ${i.batch}`].filter(Boolean).join(' · ') || '—'}</p>
        </div>
      ),
    },
    {
      key: 'qty',
      header: 'Quantidade',
      render: (i) => (
        <span className="inline-flex items-center gap-2">
          <span className="font-semibold tabular-nums">
            {i.quantity} {i.unit}
          </span>
          {i.low_stock && (
            <Badge tone="red">
              <AlertTriangle className="size-3" /> Baixo
            </Badge>
          )}
        </span>
      ),
    },
    { key: 'min', header: 'Mínimo', render: (i) => `${i.min_quantity} ${i.unit}` },
    { key: 'cost', header: 'Custo unit.', align: 'right', render: (i) => brl(i.cost_cents) },
    { key: 'exp', header: 'Validade', render: (i) => date(i.expires_at) },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (i) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button size="sm" variant="secondary" icon={<ArrowLeftRight className="size-3.5" />} onClick={() => setMoving(i)}>
            Movimentar
          </Button>
          {can('inventory:write') && (
            <IconButton icon={<Pencil className="size-4" />} onClick={() => setEditing(i)} aria-label="Editar" />
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Estoque"
        subtitle="Insumos, lotes e validades"
        actions={
          can('inventory:write') && (
            <Button icon={<Plus className="size-4" />} onClick={() => setEditing(null)}>
              Novo item
            </Button>
          )
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Kpi label="Itens cadastrados" value={all.length} icon={<Boxes className="size-4" />} />
        <Kpi label="Abaixo do mínimo" value={<span className={low ? 'text-red-500' : ''}>{low}</span>} hint={soon ? `${soon} vencendo em 30 dias` : 'Nenhum vencendo em 30 dias'} onClick={() => setFilter('low')} />
        <Kpi label="Valor em estoque" value={<Money cents={value} />} />
      </div>
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4">
          <Segmented value={filter} onChange={setFilter} items={[{ key: 'all', label: 'Todos' }, { key: 'low', label: `Estoque baixo${low ? ` (${low})` : ''}` }]} />
          <Input placeholder="Buscar item ou SKU" value={term} onChange={(e) => setTerm(e.target.value)} leading={<Search className="size-4" />} wrapperClassName="ml-auto w-full max-w-xs" />
        </div>
        {isLoading ? (
          <PageLoader />
        ) : (
          <Table
            columns={columns}
            rows={data}
            rowKey={(i) => i.id}
            onRowClick={setMoving}
            empty={<EmptyState icon={<Boxes className="size-5" />} title={filter === 'low' ? 'Nenhum item abaixo do mínimo' : 'Nenhum item cadastrado'} />}
          />
        )}
      </Card>
      {editing !== undefined && <ItemFormModal item={editing} onClose={() => setEditing(undefined)} />}
      {movingItem && <MovementModal item={movingItem} onClose={() => setMoving(null)} />}
    </>
  )
}
