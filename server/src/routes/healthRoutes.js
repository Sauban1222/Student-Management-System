import { Router } from 'express'
import mongoose from 'mongoose'
import { env } from '../config/env.js'

const router = Router()

router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    database: !env.mongoUri
      ? 'not_configured'
      : mongoose.connection.readyState === 1
        ? 'connected'
        : 'disconnected',
  })
})

export default router
