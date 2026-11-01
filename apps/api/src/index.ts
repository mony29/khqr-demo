import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { createOrder, getOrder, markPaid } from './orders.js'

const app = express()
app.use(cors())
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

// Check an order's status (the React app will poll this)
app.get('/orders/:id', async (req, res) => {
  const order = await getOrder(String(req.params.id))
  if (!order) {
    res.status(404).json({ error: 'Order not found' })
    return
  }
  res.json(order)
})

// Dev only: simulate a payment so you can test without the Bakong token
if (process.env.NODE_ENV !== 'production') {
  app.post('/dev/orders/:id/pay', (req, res) => {
    const order = markPaid(String(req.params.id))
    if (!order) {
      res.status(404).json({ error: 'Order not found or not pending' })
      return
    }
    res.json(order)
  })
}

const port = Number(process.env.PORT ?? 3000)
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`)
})