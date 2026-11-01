import * as mod from 'bakong-khqr'

// Package is CommonJS, so the real exports may sit under `default`
const pkg: any = (mod as any).default ?? mod
const { BakongKHQR, khqrData, IndividualInfo } = pkg

// CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF)
function crc16(input: string): string {
  let crc = 0xffff
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

function isCrcValid(qr: string): boolean {
  return qr.slice(-4) === crc16(qr.slice(0, -4))
}

export type QRResult =
  | { ok: true; qr: string; md5: string }
  | { ok: false; error: string }

export function createKHQR(amount: number, expiresAt: number): QRResult {
  // Same workaround as the frontend: crc16 in the package uses an undeclared `c`
  ;(globalThis as any).c = 0

  const info = new IndividualInfo(
    process.env.MERCHANT_ACCOUNT_ID,
    process.env.MERCHANT_NAME,
    process.env.MERCHANT_CITY,
    {
      currency: khqrData.currency.khr,
      amount,
      expirationTimestamp: expiresAt,
    },
  )

  console.log('info: ', info)

  const result = new BakongKHQR().generateIndividual(info)
  console.log('result: ', result)
  const qr = result?.data?.qr

  if (result?.status?.code !== 0 || typeof qr !== 'string') {
    return { ok: false, error: result?.status?.message ?? String(qr) }
  }
  if (!isCrcValid(qr)) {
    return { ok: false, error: 'QR checksum is invalid' }
  }
  return { ok: true, qr, md5: result.data.md5 }
}