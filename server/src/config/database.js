import mongoose from 'mongoose'

mongoose.set('bufferCommands', false)

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1
}

export async function connectToDatabase(uri, { log = console } = {}) {
  if (!uri) {
    log.warn('[EduManage] No MONGODB_URI configured — using persistent local storage (server/.data).')
    return false
  }

  try {
    await mongoose.connect(uri, {
      dbName: 'edumanage',
      serverSelectionTimeoutMS: 5_000,
    })
    log.info(`Connected to MongoDB (${mongoose.connection.host}/${mongoose.connection.name}).`)
    return true
  } catch (error) {
    log.warn(`[EduManage] MongoDB connection failed (${error.message}) — falling back to local storage.`)
    return false
  }
}
