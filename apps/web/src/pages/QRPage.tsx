/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
// import { BakongKHQR, IndividualInfo, khqrData } from 'bakong-khqr';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import { MERCHANT, PRODUCT } from '../config';
import { useEffect, useState } from 'react';
import { BakongKHQR, IndividualInfo, isCrcValid, khqrData } from '../lib/khqr';
import { QRCodeSVG } from 'qrcode.react';
import type { KHQRResponse, QRResult } from '../types/khqr';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';

type Order = {
  name: string;
  amount: number;
}

type Status =
  | 'pending'
  | 'paid'
  | 'expired';

const EXPIRY_MS = 1 * 15 * 1000; // 60 second

function createQR(amount: number, expiresAt: number): QRResult {
  console.log('HELLO')
  const individualInfo = new IndividualInfo(
    MERCHANT.accountId,
    MERCHANT.name,
    MERCHANT.city,
    {
      currency: khqrData.currency.khr,
      amount,
      expirationTimestamp: expiresAt,
    },
  );

  ; (globalThis as any).c = 0
  const result: KHQRResponse = new BakongKHQR().generateIndividual(individualInfo);
  // const result: KHQRResponse = new BakongKHQR().generateIndividual(individualInfo);

  console.log('result: ', result);
  const qr = result.data?.qr;

  if (result.status.code !== 0 || typeof qr !== 'string') {
    return {
      ok: false,
      error: result.status.message ?? String(qr),
    }
  }

  if (!isCrcValid(qr)) {
    return { ok: false, error: 'QR checksum is invalid' }
  }

  return {
    ok: true,
    qr,
    md5: result.data!.md5,
  }
}

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function QRPage() {
  const order = useLocation().state as Order | null;
  const navigate = useNavigate();

  const [expiresAt] = useState(() => Date.now() + EXPIRY_MS);
  const [result] = useState(() => order ? createQR(order.amount, expiresAt) : null);
  const [status, setStatus] = useState<Status>('pending');
  const [secondsLeft, setSecondsLeft] = useState(EXPIRY_MS / 1000);

  useEffect(() => {
    if (status !== 'pending') return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((expiresAt - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left === 0) setStatus('expired')
    }, 1000)
    return () => clearInterval(id)
  }, [status, expiresAt])

  // Opened /qr directly with no order, go back to start
  if (!order || !result) return <Navigate to="/" replace />

  if (!result.ok) return <pre>Could not create QR: {result.error}</pre>

  if (status === 'paid') {
    return (
      <div style={{ textAlign: 'center' }}>
        <h2>Payment received</h2>
        <p>Thank you! {order.name}: {order.amount} KHR</p>
        <button onClick={() => navigate('/')}>Back to shop</button>
      </div>
    )
  }

  if (status === 'expired') {
    return (
      <div style={{ textAlign: 'center' }}>
        <h2>QR expired</h2>
        <p>Please create a new one.</p>
        <button onClick={() => navigate('/')}>Start over</button>
      </div>
    )
  }

  return (
    <div style={{ textAlign: 'center' }}>
      <h2>{order.name}: {order.amount} KHR</h2>
      <QRCodeSVG value={result.qr} size={280} marginSize={2} bgColor="#ffffff" fgColor="#000000" />
      <p>Scan with any KHQR banking app</p>
      <p>Expires in {formatTime(secondsLeft)}</p>
      <button onClick={() => setStatus('paid')}>I've paid</button>
    </div>
  )
}