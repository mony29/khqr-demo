import 'dotenv/config'

const Env = {
  PORT: Number(process.env.PORT ?? 3000),
  IS_PROD: process.env.NODE_ENV === 'production',
  MERCHANT_ACCOUNT_ID: process.env.MERCHANT_ACCOUNT_ID ?? '',
  MERCHANT_NAME: process.env.MERCHANT_NAME ?? '',
  MERCHANT_CITY: process.env.MERCHANT_CITY ?? '',
  BAKONG_TOKEN: process.env.BAKONG_TOKEN ?? '',
  BAKONG_API_URL: (process.env.BAKONG_API_URL ?? '').replace(/\/+$/, ''),
  // 'on' = really call Bakong. Anything else = never call (use /dev/orders/:id/pay)
  BAKONG_CHECK: process.env.BAKONG_CHECK === 'on',
  CORS_ORIGIN: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
} as const

export function assertEnv() {
  const missing = (
    ['MERCHANT_ACCOUNT_ID', 'MERCHANT_NAME', 'MERCHANT_CITY'] as const
  ).filter((k) => !Env[k])
  if (Env.BAKONG_CHECK && (!Env.BAKONG_TOKEN || !Env.BAKONG_API_URL)) {
    missing.push('BAKONG_TOKEN' as never, 'BAKONG_API_URL' as never)
  }
  if (missing.length) {
    throw new Error(`Missing env: ${missing.join(', ')}`)
  }
}

export default Env
