import mongoose from 'mongoose'

mongoose.set('bufferCommands', false)

let initialConnectPromise = null

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1
}

export async function waitForInitialDatabase() {
  if (initialConnectPromise) {
    await initialConnectPromise
  }
}

export async function connectToDatabase(uri, { log = console } = {}) {
  if (!uri) {
    log.warn('[EduManage] No MONGODB_URI configured — using persistent local storage (server/.data).')
    return false
  }

  initialConnectPromise = (async () => {
    try {
      await mongoose.connect(uri, {
        dbName: 'edumanage',
        serverSelectionTimeoutMS: 5_000,
        socketTimeoutMS: 45_000,
        maxPoolSize: 10,
      })
      log.info(`Connected to MongoDB (${mongoose.connection.host}/${mongoose.connection.name}).`)
      return true
    } catch (error) {
      log.warn(`[EduManage] MongoDB connection failed (${error.message}) — falling back to local storage.`)
      return false
    }
  })()

  return initialConnectPromise
}
