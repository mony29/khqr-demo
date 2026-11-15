import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { createOrder, fetchOrder, NotFoundError } from '../lib/api'
import type { Order } from '../types/order'

const POLL_MS = 3000
const OFFLINE_AFTER_FAILS = 3

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function QRPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [failedPolls, setFailedPolls] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  const [renewing, setRenewing] = useState(false)

  const status = order?.status

  // Load the order, then keep polling while it is pending
  useEffect(() => {
    if (!id) return
    if (status && status !== 'pending') return // paid or expired, stop

    let cancelled = false

    async function load() {
      // Skip polls while the tab is hidden (saves the daily Bakong quota)
      if (document.hidden) return
      try {
        const o = await fetchOrder(id!)
        if (cancelled) return
        setOrder(o)
        setError('')
        setFailedPolls(0)
      } catch (e) {
        if (cancelled) return
        if (e instanceof NotFoundError) setError('Order not found')
        else setFailedPolls((n) => n + 1) // the next poll retries
      }
    }

    load()
    const timer = setInterval(load, POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [id, status])

  // Countdown display only. The server decides when it is really expired.
  useEffect(() => {
    if (status !== 'pending') return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [status])

  async function renew() {
    setRenewing(true)
    try {
      const next = await createOrder('coffee')
      navigate(`/qr/${next.id}`, { replace: true })
      setOrder(null)
    } catch {
      setError('Could not create a new QR. Is the API running?')
    } finally {
      setRenewing(false)
    }
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center' }}>
        <p>{error}</p>
        <button onClick={() => navigate('/')}>Back to shop</button>
      </div>
    )
  }

  if (!order) {
    return (
      <p style={{ textAlign: 'center' }}>
        {failedPolls >= OFFLINE_AFTER_FAILS ? 'Cannot reach the API. Retrying...' : 'Loading...'}
      </p>
    )
  }

  if (order.status === 'paid') {
    return (
      <div style={{ textAlign: 'center' }}>
        <h2>Payment received</h2>
        <p>Thank you! {order.name}: {order.amount} KHR</p>
        <button onClick={() => navigate('/')}>Back to shop</button>
      </div>
    )
  }

  if (order.status === 'expired') {
    return (
      <div style={{ textAlign: 'center' }}>
        <h2>QR expired</h2>
        <p>Please generate a new one.</p>
        <button onClick={renew} disabled={renewing}>
          {renewing ? 'Creating...' : 'Generate new QR'}
        </button>{' '}
        <button onClick={() => navigate('/')}>Back to shop</button>
      </div>
    )
  }

  const secondsLeft = Math.max(0, Math.round((order.expiresAt - now) / 1000))

  return (
    <div style={{ textAlign: 'center' }}>
      <h2>{order.name}: {order.amount} KHR</h2>
      <QRCodeSVG value={order.qr} size={280} marginSize={2} bgColor="#ffffff" fgColor="#000000" />
      <p>Scan with any KHQR banking app</p>
      <p>Expires in {formatTime(secondsLeft)}</p>
      <p>
        {failedPolls >= OFFLINE_AFTER_FAILS
          ? 'Connection problem, retrying...'
          : 'Waiting for payment...'}
      </p>
    </div>
  )
}
