import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { acceptInvitation, login, logout, me, register } from '../controllers/auth.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import { env } from '../config/env.js'
import { schemas } from '../validators/schemas.js'

const router = Router()
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.nodeEnv === 'test' ? 1000 : 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
})
const invitationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { success: false, message: 'Too many invitation attempts. Please try again later.' },
})

router.post('/register', authRateLimit, validate({ body: schemas.register }), register)
router.post('/login', authRateLimit, validate({ body: schemas.login }), login)
router.post('/accept-invitation', invitationRateLimit, validate({ body: schemas.acceptInvitation }), acceptInvitation)
router.get('/me', requireAuth, me)
router.post('/logout', requireAuth, logout)

export default router
