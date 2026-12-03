import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import studentRoutes from './routes/student.routes.js'
import userRoutes from './routes/user.routes.js'
import mongoose from 'mongoose'

const app = express()

app.use(helmet())
app.use(cors({ origin: env.clientUrl, credentials: true }))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())
app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1
  res.status(connected ? 200 : 503).json({
    success: connected,
    message: connected ? 'Service is healthy.' : 'Database connection is unavailable.',
    data: { status: connected ? 'ok' : 'unavailable', database: connected ? 'connected' : 'disconnected' },
  })
})
app.use('/api/auth', authRoutes)
app.use('/api/students', studentRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/users', userRoutes)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
