// import { BakongKHQR, IndividualInfo, khqrData } from 'bakong-khqr';
import { MERCHANT, PRODUCT } from '../config';
import { useEffect, useState } from 'react';
import { BakongKHQR, IndividualInfo, khqrData } from '../lib/khqr';
import { QRCodeSVG } from 'qrcode.react';

function createQR() {
  const info = new IndividualInfo(
    MERCHANT.accountId,
    MERCHANT.name,
    MERCHANT.city,
    {
      currency: khqrData.currency.khr,
      amount: PRODUCT.amount,
      expirationTimestamp: Date.now() + 5 * 60 * 1000, // 5 minutes
    },
  );

  return new BakongKHQR().generateIndividual(info);
}

export default function QRPage() {
  const [result] = useState(createQR);
  
  useEffect(() => {
    console.log('result: ', result)
  }, [result]);

  if (!result?.data || typeof result.data.qr !== 'string') {
    return <pre>
      Failed to generate QR: {JSON.stringify(result?.status)}
    </pre>
  }

  return (
    <div>
      <h2>{PRODUCT.name}: {PRODUCT.amount} KHR</h2>
      <QRCodeSVG value={result.data.qr} size={280} marginSize={2} />
      <p>Scan with any KHQR banking app</p>
    </div>
  )
}