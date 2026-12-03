import mongoose from 'mongoose'

mongoose.set('bufferCommands', false)

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1
}

export async function connectToDatabase(uri, { log = console } = {}) {
  if (!uri) {
    log.warn('[EduManage] No MONGODB_URI configured — running with in-memory data store.')
    return false
  }

  try {
    await mongoose.connect(uri, {
      dbName: 'edumanage',
      serverSelectionTimeoutMS: 3_000,
    })
    log.info(`Connected to MongoDB (${mongoose.connection.host}/${mongoose.connection.name}).`)
    return true
  } catch (error) {
    log.warn(`[EduManage] MongoDB not connected (${error.message}) — running with in-memory data store.`)
    return false
  }
}
