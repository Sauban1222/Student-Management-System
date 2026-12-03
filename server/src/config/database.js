import mongoose from 'mongoose'

export async function connectToDatabase(uri, { log = console } = {}) {
  await mongoose.connect(uri, {
    dbName: 'edumanage',
    serverSelectionTimeoutMS: 10_000,
  })
  log.info(`Connected to MongoDB (${mongoose.connection.host}/${mongoose.connection.name}).`)
}
