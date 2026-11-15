import { randomUUID } from 'node:crypto'
import { bakongEnabled, checkPaid } from './bakong.js'
import { createKHQR } from './khqr.js'
import type { Order, PublicOrder } from './types/order.js'

const PRODUCTS: Record<string, { name: string; amount: number }> = {
  coffee: { name: 'Coffee', amount: 100 }, // KHR
}

const EXPIRY_MS = 5 * 60 * 1000
// 5 min / 15 s = about 20 calls per order, so roughly 5 test orders a day.
const MIN_CHECK_INTERVAL_MS = 15_000
// Keep finished orders a while so late page loads still work, then drop them
const KEEP_AFTER_EXPIRY_MS = 60 * 60 * 1000

const orders = new Map<string, Order>()

export function toPublic(o: Order): PublicOrder {
  const { id, name, amount, qr, status, expiresAt } = o
  return { id, name, amount, qr, status, expiresAt }
}

export function createOrder(productId: string): PublicOrder | { error: string } {
  const product = PRODUCTS[productId]
  if (!product) return { error: 'Unknown product' }

  const now = Date.now()
  const expiresAt = now + EXPIRY_MS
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
    createdAt: now,
    lastCheckedAt: 0,
  }
  orders.set(order.id, order)
  return toPublic(order)
}

export async function getOrder(id: string): Promise<PublicOrder | undefined> {
  const order = orders.get(id)
  if (!order) return undefined

  if (order.status === 'pending') {
    const now = Date.now()
    const due = now - order.lastCheckedAt >= MIN_CHECK_INTERVAL_MS

    if (due && bakongEnabled()) {
      // Set BEFORE awaiting so parallel requests don't trigger a second call
      order.lastCheckedAt = now
      if (await checkPaid(order) && order.status === 'pending') order.status = 'paid'
    }

    // Paid is checked first, so a payment right before expiry still counts
    if (order.status === 'pending' && Date.now() > order.expiresAt) {
      order.status = 'expired'
    }
  }
  return toPublic(order)
}

// Dev only: pretend the payment arrived
export function markPaid(id: string): PublicOrder | undefined {
  const order = orders.get(id)
  if (!order || order.status !== 'pending') return undefined
  order.status = 'paid'
  return toPublic(order)
}

// Drop old orders so the in-memory map does not grow forever
export function startCleanup(): void {
  setInterval(() => {
    const cutoff = Date.now() - KEEP_AFTER_EXPIRY_MS
    for (const [id, o] of orders) {
      if (o.expiresAt < cutoff) orders.delete(id)
    }
  }, 10 * 60 * 1000).unref()
}
