import { readFileSync, writeFileSync } from 'node:fs'

// Bakong free individual token: 100 requests per day.
const DAILY_BUDGET = 90 // stay under Bakong's 100/day

// Persisted to a small file so restarts (tsx watch reloads) don't reset the count
const BUDGET_FILE = new URL('../../.bakong-budget.json', import.meta.url)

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

export function isPaused(): boolean {
  return Date.now() < blockedUntil
}

// Call when Bakong says its own limit is reached
export function pauseFor(ms: number): void {
  blockedUntil = Date.now() + ms
  persist()
}

// Reserve one call from today's budget. Returns false when none are left.
export function takeBudget(): boolean {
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
