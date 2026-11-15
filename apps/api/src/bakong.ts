import { readFileSync, writeFileSync } from 'node:fs'
import Api from './constants/api.js'
import Env from './constants/env.js'
import type { Order } from './types/order.js'

// Bakong free individual token: 100 requests per day.
const DAILY_BUDGET = 90 // stay under Bakong's 100/day

// Persisted to a small file so restarts (tsx watch reloads) don't reset the count
const BUDGET_FILE = new URL('../.bakong-budget.json', import.meta.url)

let calls = 0
let day = new Date().toDateString()
let blockedUntil = 0 // set when Bakong itself says the limit is reached

try {
  const saved = JSON.parse(readFileSync(BUDGET_FILE, 'utf8'))
  if (saved.day === day) {
    calls = Number(saved.calls) || 0
    blockedUntil = Number(saved.blockedUntil) || 0
  }
} catch {
  // no file yet, start fresh
}

function persist() {
  try {
    writeFileSync(BUDGET_FILE, JSON.stringify({ day, calls, blockedUntil }))
  } catch {
    // not critical
  }
}

export function bakongEnabled(): boolean {
  return Env.BAKONG_CHECK && Date.now() >= blockedUntil
}

function takeBudget(): boolean {
  const today = new Date().toDateString()
  if (today !== day) {
    day = today
    calls = 0
  }
  if (calls >= DAILY_BUDGET) {
    console.warn('Own daily budget reached, skipping Bakong check')
    return false
  }
  calls++
  persist()
  console.log(`Bakong call ${calls}/${DAILY_BUDGET} today`)
  return true
}

// Returns true only when a matching transaction was found for this order
export async function checkPaid(order: Order): Promise<boolean> {
  if (!bakongEnabled() || !takeBudget()) return false

  try {
    const res = await fetch(`${Env.BAKONG_API_URL}/${Api.CheckTransactionByMD5}`, {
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
      blockedUntil = Date.now() + 60 * 60 * 1000
      persist()
      console.warn('Bakong daily limit reached, pausing checks for 1 hour')
      return false
    }
    // "Not paid yet"
    if (body?.responseCode === 1 && body?.errorCode === 1) return false

    if (!res.ok || body?.responseCode !== 0 || !body?.data) {
      console.warn('Bakong check problem:', res.status, body?.responseMessage, body?.errorCode)
      return false
    }

    const tx = body.data
    const amountOk = Number(tx.amount) >= order.amount
    const currencyOk = !tx.currency || tx.currency === 'KHR'
    if (!amountOk || !currencyOk) {
      console.warn('Transaction amount/currency mismatch:', tx.amount, tx.currency)
      return false
    }
    return true
  } catch (err) {
    console.warn('Bakong check failed:', err)
    return false
  }
}
