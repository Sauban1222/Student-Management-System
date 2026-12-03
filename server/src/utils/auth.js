import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'

export const authCookieName = 'edumanage_session'

export function createAuthToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), tokenVersion: user.tokenVersion ?? 0 },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' },
  )
}

export function setAuthCookie(res, token) {
  res.cookie(authCookieName, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'strict',
    path: '/api',
  })
}

export function clearAuthCookie(res) {
  res.clearCookie(authCookieName, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'strict',
    path: '/api',
  })
}
