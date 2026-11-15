import express from 'express'
import cors from 'cors'
import Env, { assertEnv } from './constants/env.js'
import { createOrder, getOrder, markPaid, startCleanup } from './orders.js'

assertEnv()

const app = express()
app.use(cors({ origin: Env.CORS_ORIGIN }))
app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

// Create an order. The client sends only the product id, never the price.
app.post('/orders', (req, res) => {
  const result = createOrder(String(req.body?.productId ?? ''))
  if ('error' in result) {
    res.status(400).json(result)
    return
  }
  res.status(201).json(result)
})

// Check an order's status (the React app polls this)
app.get('/orders/:id', async (req, res) => {
  const order = await getOrder(req.params.id)
  if (!order) {
    res.status(404).json({ error: 'Order not found' })
    return
  }
  res.json(order)
})

// Dev only: simulate a payment so you can test without the Bakong token
if (!Env.IS_PROD) {
  app.post('/dev/orders/:id/pay', (req, res) => {
    const order = markPaid(req.params.id)
    if (!order) {
      res.status(404).json({ error: 'Order not found or not pending' })
      return
    }
    res.json(order)
  })
}

startCleanup()
app.listen(Env.PORT, () => {
  console.log(`API running on http://localhost:${Env.PORT}`)
  console.log(`Bakong check: ${Env.BAKONG_CHECK ? 'on' : 'off (use /dev/orders/:id/pay)'}`)
})
