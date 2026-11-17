import type { ErrorRequestHandler, RequestHandler } from 'express'
import { AppError } from '../errors.js'

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' })
}

// Express 5 forwards rejected async handlers here too
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.message })
    return
  }
  console.error('Unhandled error:', err)
  res.status(500).json({ error: 'Internal server error' })
}
