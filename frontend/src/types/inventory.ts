export interface InventoryItem {
  id: number
  name: string
  sku: string
  unit: string
  quantity: number
  min_quantity: number
  cost_cents: number
  batch: string
  expires_at: string | null
  low_stock: boolean
  created_at: string
}

export type InventoryItemInput = Partial<Omit<InventoryItem, 'id' | 'quantity' | 'low_stock' | 'created_at'>>

export type MovementType = 'IN' | 'OUT' | 'ADJUST'

export interface StockMovement {
  id: number
  type: MovementType
  quantity: number
  reason: string
  created_at: string
}
