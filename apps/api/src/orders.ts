import { randomUUID } from 'node:crypto'
import { createKHQR } from './khqr.js'

// Prices live on the server, so the browser can never choose its own amount
const PRODUCTS: Record<string, { name: string; amount: number }> = {
  coffee: { name: 'Coffee', amount: 100 }, // KHR
}

const EXPIRY_MS = 5 * 60 * 1000

export type OrderStatus = 'pending' | 'paid' | 'expired'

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
}

const orders = new Map<string, Order>()

// FAKE for now. Replace the body with the real Bakong
// check_transaction_by_md5 call when the token arrives.
async function checkPaid(_md5: string): Promise<boolean> {
  return false
}

export function createOrder(productId: string): Order | { error: string } {
  const product = PRODUCTS[productId]
  if (!product) return { error: 'Unknown product' }

  const expiresAt = Date.now() + EXPIRY_MS
  const result = createKHQR(product.amount, expiresAt)
  if (!result.ok) return { error: result.error }

  const order: Order = {
    id: randomUUID(),
    productId,
    name: product.name,
    amount: product.amount,
    qr: result.qr,
    md5: result.md5,
    status: 'pending',
    expiresAt,
    createdAt: Date.now(),
  }
  orders.set(order.id, order)
  return order
}

export async function getOrder(id: string): Promise<Order | undefined> {
  const order = orders.get(id)
  if (!order) return undefined

  if (order.status === 'pending') {
    if (await checkPaid(order.md5)) {
      order.status = 'paid'
    } else if (Date.now() > order.expiresAt) {
      order.status = 'expired'
    }
  }
  return order
}

// Dev only: pretend the payment arrived
export function markPaid(id: string): Order | undefined {
  const order = orders.get(id)
  if (order && order.status === 'pending') order.status = 'paid'
  return order
}