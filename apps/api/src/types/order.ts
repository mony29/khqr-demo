export type OrderStatus = 'pending' | 'paid' | 'expired'

// Full order, kept in memory on the server only
export interface Order {
  id: string
  productId: string
  name: string
  amount: number
  qr: string
  md5: string
  status: OrderStatus
  expiresAt: number
  createdAt: number
  lastCheckedAt: number
}

// What the client is allowed to see (no md5, no internal timestamps)
export type PublicOrder = Pick<
  Order,
  'id' | 'name' | 'amount' | 'qr' | 'status' | 'expiresAt'
>
