import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { fetchOrder, NotFoundError } from '../lib/api'
import type { Order } from '../lib/api'

const POLL_MS = 3000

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
  const [now, setNow] = useState(() => Date.now())

  const status = order?.status

  // Load the order, then keep polling while it is pending
  useEffect(() => {
    if (!id) return
    if (status && status !== 'pending') return // paid or expired, stop

    let cancelled = false
    // async function load() {
    //   try {
    //     const o = await fetchOrder(id!)
    //     if (!cancelled) setOrder(o)
    //   } catch {
    //     if (!cancelled) setError('Order not foundd')
    //   }
    // }

    async function load() {
      try {
        const o = await fetchOrder(id!)
        if (cancelled) return
        setOrder(o)
        setError('')
      } catch (e) {
        if (cancelled) return
        if (e instanceof NotFoundError) setError('Order not found')
        // Other errors (like the API restarting) are ignored, the next poll retries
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

  if (error) {
    return (
      <div style={{ textAlign: 'center' }}>
        <p>{error}</p>
        <button onClick={() => navigate('/')}>Back to shop</button>
      </div>
    )
  }

  if (!order) return <p style={{ textAlign: 'center' }}>Loading...</p>

  if (order.status === 'paid') {
    return (
      <div style={{ textAlign: 'center' }}>
        <h2>Payment received</h2>
        <p>Thank you! {order.name}: {order.amount} KHR</p>
        <button onClick={() => navigate('/')}>Back to shop</button>
      </div>
    )
  }

  if (order.status === 'expires') {
    return (
      <div style={{ textAlign: 'center' }}>
        <h2>QR expired</h2>
        <p>Please create a new one.</p>
        <button onClick={() => navigate('/')}>Start over</button>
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
      <p>Waiting for payment...</p>
    </div>
  )
}