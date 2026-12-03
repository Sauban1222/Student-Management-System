import { Router } from 'express'
import { getStats } from '../controllers/dashboard.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import { schemas } from '../validators/schemas.js'

const router = Router()

router.get('/stats', requireAuth, validate({ query: schemas.dashboardQuery }), getStats)

export default router
