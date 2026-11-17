import cors from 'cors'
import express from 'express'
import Env from './config/env.js'
import { errorHandler, notFound } from './middleware/error.js'
import { routes } from './routes/index.js'

// Builds the app without listening, so it can be tested later
export function createApp() {
  const app = express()
  app.use(cors({ origin: Env.CORS_ORIGIN }))
  app.use(express.json())
  app.use(routes)
  app.use(notFound)
  app.use(errorHandler)
  return app
}
