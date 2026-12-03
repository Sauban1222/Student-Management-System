import { Router } from 'express'
import { get, getProfile, invite, list, remove, update, updateProfile } from '../controllers/user.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { requireRole } from '../middleware/role.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import { schemas } from '../validators/schemas.js'

const router = Router()
const requireAdmin = requireRole('Admin')

router.use(requireAuth)
router.get('/me', getProfile)
router.put('/me', validate({ body: schemas.profileUpdate }), updateProfile)
router.get('/', requireAdmin, validate({ query: schemas.userQuery }), list)
router.post('/invite', requireAdmin, validate({ body: schemas.invite }), invite)
router.get('/:id', requireAdmin, validate({ params: schemas.userIdParams }), get)
router.put('/:id', requireAdmin, validate({ params: schemas.userIdParams, body: schemas.userUpdate }), update)
router.delete('/:id', requireAdmin, validate({ params: schemas.userIdParams }), remove)

export default router
