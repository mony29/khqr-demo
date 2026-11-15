export type OrderStatus = 'pending' | 'paid' | 'expired'

export type Order = {
  id: string
  name: string
  amount: number
  qr: string
  status: OrderStatus
  expiresAt: number
}
