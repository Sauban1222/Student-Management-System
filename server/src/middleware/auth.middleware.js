import jwt from 'jsonwebtoken'
import { isDatabaseConnected } from '../config/database.js'
import { env } from '../config/env.js'
import User from '../models/User.js'
import { memoryStore } from '../store/memoryStore.js'
import HttpError from '../utils/HttpError.js'

export async function requireAuth(req, res, next) {
  const cookieToken = req.cookies?.edumanage_session
  const authorization = req.get('authorization')
  const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
  const token = cookieToken || bearerToken

  if (!token) return next(new HttpError(401, 'Authentication is required.'))

  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] })
    if (typeof payload === 'string' || !payload.sub || !Number.isInteger(payload.tokenVersion)) {
      throw new HttpError(401, 'Session is invalid. Please sign in again.')
    }

    const user = isDatabaseConnected()
      ? await User.findById(payload.sub).select('+tokenVersion')
      : await memoryStore.findUserById(payload.sub)

    if (!user || !user.isActive || user.tokenVersion !== payload.tokenVersion) {
      throw new HttpError(401, 'Session is no longer valid. Please sign in again.')
    }

    req.user = user
    next()
  } catch (error) {
    if (error instanceof HttpError) return next(error)
    if (error.name === 'TokenExpiredError') return next(new HttpError(401, 'Session expired. Please sign in again.'))
    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return next(new HttpError(401, 'Session is invalid. Please sign in again.'))
    }
    next(error)
  }
}
