import fs from 'node:fs'
import path from 'node:path'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { isDatabaseConnected, waitForInitialDatabase } from './config/database.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import authRoutes from './routes/auth.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import studentRoutes from './routes/student.routes.js'
import userRoutes from './routes/user.routes.js'

const app = express()
const clientDistDir = path.resolve(import.meta.dirname, '../../client/dist')

app.set('trust proxy', 1)
app.use(helmet({
  contentSecurityPolicy: false,
  frameguard: false,
  crossOriginEmbedderPolicy: false,
}))
app.use(cors({
  origin: true,
  credentials: true,
  exposedHeaders: ['X-Auth-Token'],
}))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())

app.get('/api/health', (_req, res) => {
  const connected = isDatabaseConnected()
  res.status(200).json({
    success: true,
    message: connected ? 'Service is healthy (MongoDB connected).' : 'Service is healthy (local persistent store).',
    data: {
      status: 'ok',
      database: connected ? 'mongodb' : 'local',
    },
  })
})

app.use('/api', async (req, _res, next) => {
  if (req.path !== '/health') {
    await waitForInitialDatabase()
  }
  return next()
})
app.use('/api/auth', authRoutes)
app.use('/api/students', studentRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/users', userRoutes)
app.use('/api', notFoundHandler)

if (fs.existsSync(clientDistDir)) {
  app.use('/assets', express.static(path.join(clientDistDir, 'assets'), {
    immutable: true,
    maxAge: '1y',
  }), notFoundHandler)
  app.use(express.static(clientDistDir, {
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
      }
    },
  }))
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && !path.extname(req.path)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
      return res.sendFile(path.join(clientDistDir, 'index.html'))
    }
    return next()
  })
} else {
  app.use(notFoundHandler)
}

app.use((err, _req, res, next) => {
  if (err.name === 'MongooseError' || err.name === 'MongoNetworkError' || err.message?.includes('buffering timed out')) {
    console.warn('[EduManage] Transient database error:', err.message)
    return res.status(503).json({
      success: false,
      message: 'Database connection is recovering. Please try again in a moment.',
    })
  }
  return next(err)
})

app.use(errorHandler)

export default app
