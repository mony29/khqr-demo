import { Router } from 'express'
import Env from '../config/env.js'
import { devRouter } from './dev.routes.js'
import { ordersRouter } from './orders.routes.js'

export const routes = Router()

routes.get('/health', (_req, res) => {
  res.json({ ok: true })
})

routes.use('/orders', ordersRouter)

if (!Env.IS_PROD) {
  routes.use('/dev', devRouter)
}
