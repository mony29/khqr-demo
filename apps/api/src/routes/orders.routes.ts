import { Router } from 'express'
import { createOrder, getOrder } from '../orders/order.service.js'

export const ordersRouter = Router()

// Create an order. The client sends only the product id, never the price.
ordersRouter.post('/', (req, res) => {
  const productId = req.body?.productId
  const order = createOrder(typeof productId === 'string' ? productId : '')
  res.status(201).json(order)
})

// Check an order's status (the React app polls this)
ordersRouter.get('/:id', async (req, res) => {
  res.json(await getOrder(req.params.id))
})
