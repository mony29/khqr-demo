import { randomUUID } from 'node:crypto'
import { bakongEnabled, checkPaid } from '../bakong/client.js'
import { AppError } from '../errors.js'
import { createKHQR } from '../khqr/generate.js'
import { orderStore } from './order.store.js'
import type { Order, PublicOrder } from './order.types.js'
import { PRODUCTS } from './products.js'

const EXPIRY_MS = 5 * 60 * 1000
// 5 min / 15 s = about 20 calls per order, so roughly 5 test orders a day.
const MIN_CHECK_INTERVAL_MS = 15_000
// Keep finished orders a while so late page loads still work, then drop them
const KEEP_AFTER_EXPIRY_MS = 60 * 60 * 1000

export function toPublic(o: Order): PublicOrder {
  const { id, name, amount, qr, status, expiresAt } = o
  return { id, name, amount, qr, status, expiresAt }
}

export function createOrder(productId: string): PublicOrder {
  const product = PRODUCTS[productId]
  if (!product) throw new AppError(400, 'Unknown product')

  const now = Date.now()
  const expiresAt = now + EXPIRY_MS
  const result = createKHQR(product.amount, expiresAt)
  if (!result.ok) throw new AppError(400, result.error)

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
  orderStore.save(order)
  return toPublic(order)
}

export async function getOrder(id: string): Promise<PublicOrder> {
  const order = orderStore.get(id)
  if (!order) throw new AppError(404, 'Order not found')

  if (order.status === 'pending') {
    const now = Date.now()
    const due = now - order.lastCheckedAt >= MIN_CHECK_INTERVAL_MS

    if (due && bakongEnabled()) {
      // Set BEFORE awaiting so parallel requests don't trigger a second call
      order.lastCheckedAt = now
      const result = await checkPaid(order)
      if (result === 'paid' && order.status === 'pending') order.status = 'paid'
    }

    // Paid is checked first, so a payment right before expiry still counts
    if (order.status === 'pending' && Date.now() > order.expiresAt) {
      order.status = 'expired'
    }
  }
  return toPublic(order)
}

// Dev only: pretend the payment arrived
export function markPaid(id: string): PublicOrder {
  const order = orderStore.get(id)
  if (!order || order.status !== 'pending') {
    throw new AppError(404, 'Order not found or not pending')
  }
  order.status = 'paid'
  return toPublic(order)
}

// Drop old orders so the in-memory store does not grow forever
export function startCleanup(): void {
  setInterval(() => {
    orderStore.deleteExpiredBefore(Date.now() - KEEP_AFTER_EXPIRY_MS)
  }, 10 * 60 * 1000).unref()
}
