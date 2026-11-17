import Env from '../config/env.js'
import type { Order } from '../orders/order.types.js'
import { isPaused, pauseFor, takeBudget } from './budget.js'

const CHECK_BY_MD5_PATH = 'v1/check_transaction_by_md5'

// paid    = matching transaction found
// unpaid  = Bakong answered "not paid yet"
// skipped = we did not call Bakong (disabled, paused or budget used up)
// error   = call failed or the reply was unusable / did not match the order
export type CheckResult = 'paid' | 'unpaid' | 'skipped' | 'error'

export function bakongEnabled(): boolean {
  return Env.BAKONG_CHECK && !isPaused()
}

export async function checkPaid(order: Order): Promise<CheckResult> {
  if (!bakongEnabled() || !takeBudget()) return 'skipped'

  try {
    const res = await fetch(`${Env.BAKONG_API_URL}/${CHECK_BY_MD5_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${Env.BAKONG_TOKEN}`,
      },
      body: JSON.stringify({ md5: order.md5 }),
      signal: AbortSignal.timeout(8000),
    })
    const body: any = await res.json().catch(() => null)

    if (body?.errorCode === 17) {
      pauseFor(60 * 60 * 1000)
      console.warn('Bakong daily limit reached, pausing checks for 1 hour')
      return 'skipped'
    }
    // "Not paid yet"
    if (body?.responseCode === 1 && body?.errorCode === 1) return 'unpaid'

    if (!res.ok || body?.responseCode !== 0 || !body?.data) {
      console.warn('Bakong check problem:', res.status, body?.responseMessage, body?.errorCode)
      return 'error'
    }

    const tx = body.data
    const amountOk = Number(tx.amount) >= order.amount
    const currencyOk = !tx.currency || tx.currency === 'KHR'
    if (!amountOk || !currencyOk) {
      console.warn('Transaction amount/currency mismatch:', tx.amount, tx.currency)
      return 'error'
    }
    return 'paid'
  } catch (err) {
    console.warn('Bakong check failed:', err)
    return 'error'
  }
}
