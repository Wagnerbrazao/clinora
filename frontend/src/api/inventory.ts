import type { InventoryItem, InventoryItemInput, MovementType, StockMovement } from '@/types'
import { http } from './client'

export const inventoryApi = {
  list: (params?: { low?: string; search?: string }) => http.get<InventoryItem[]>('/inventory', params),
  create: (data: InventoryItemInput) => http.post<InventoryItem>('/inventory', data),
  update: (id: number, data: InventoryItemInput) => http.patch<InventoryItem>(`/inventory/${id}`, data),
  remove: (id: number) => http.del(`/inventory/${id}`),
  move: (id: number, type: MovementType, quantity: number, reason: string) =>
    http.post<InventoryItem>(`/inventory/${id}/move`, { type, quantity, reason }),
  movements: (id: number) => http.get<StockMovement[]>(`/inventory/${id}/movements`),
}
