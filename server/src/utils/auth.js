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

function cookieOptions(res) {
  const req = res.req
  const isHttps = Boolean(req?.secure || req?.get('x-forwarded-proto') === 'https')
  return {
    httpOnly: true,
    secure: isHttps || env.isProduction,
    sameSite: isHttps ? 'none' : 'lax',
    path: '/api',
  }
}

export function setAuthCookie(res, token) {
  res.cookie(authCookieName, token, cookieOptions(res))
}

export function clearAuthCookie(res) {
  res.clearCookie(authCookieName, cookieOptions(res))
}
