import type { Order } from './order.types.js'

// In-memory storage (lost on restart). Kept behind these functions so it can
// be swapped for a database later without touching the service.
const orders = new Map<string, Order>()

export const orderStore = {
  get: (id: string) => orders.get(id),
  save: (order: Order) => void orders.set(order.id, order),

  // Remove orders that expired before `cutoff`
  deleteExpiredBefore(cutoff: number): void {
    for (const [id, o] of orders) {
      if (o.expiresAt < cutoff) orders.delete(id)
    }
  },
}
