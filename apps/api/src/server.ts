import { createApp } from './app.js'
import Env, { assertEnv } from './config/env.js'
import { startCleanup } from './orders/order.service.js'

assertEnv()

startCleanup()
createApp().listen(Env.PORT, () => {
  console.log(`API running on http://localhost:${Env.PORT}`)
  console.log(`Bakong check: ${Env.BAKONG_CHECK ? 'on' : 'off (use /dev/orders/:id/pay)'}`)
})
