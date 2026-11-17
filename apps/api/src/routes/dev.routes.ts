import { Router } from 'express'
import { markPaid } from '../orders/order.service.js'

// Dev only: simulate a payment so you can test without the Bakong token
export const devRouter = Router()

devRouter.post('/orders/:id/pay', (req, res) => {
  res.json(markPaid(req.params.id))
})
