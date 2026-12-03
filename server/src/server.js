import app from './app.js'
import { connectToDatabase } from './config/database.js'
import { env } from './config/env.js'
import mongoose from 'mongoose'

let server
let shuttingDown = false

function logDatabaseError(prefix, error) {
  const safeMessage = env.mongoUri
    ? error.message
        .replaceAll(env.mongoUri, '[MongoDB URI redacted]')
        .replace(/(mongodb(?:\+srv)?:\/\/)[^@\s/]+@/gi, '$1[credentials redacted]@')
    : error.message
  console.error(`${prefix}: ${safeMessage}`)
}

async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  console.info(`${signal} received; shutting down EduManage API.`)

  const forceTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out.')
    process.exitCode = 1
  }, 10_000)
  forceTimer.unref()

  try {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
    await mongoose.disconnect()
  } catch (error) {
    console.error('Error during graceful shutdown:', error)
    process.exitCode = 1
  } finally {
    clearTimeout(forceTimer)
  }
}

process.once('SIGINT', () => void shutdown('SIGINT'))
process.once('SIGTERM', () => void shutdown('SIGTERM'))
mongoose.connection.on('disconnected', () => console.warn('MongoDB connection lost.'))
mongoose.connection.on('error', (error) => logDatabaseError('MongoDB connection error', error))

await connectToDatabase(env.mongoUri)
server = app.listen(env.port, '0.0.0.0', () => {
  console.info(`EduManage listening on http://0.0.0.0:${env.port}`)
})
