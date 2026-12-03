import { Router } from 'express'
import { create, get, list, remove, update } from '../controllers/student.controller.js'
import { requireAuth } from '../middleware/auth.middleware.js'
import { validate } from '../middleware/validate.middleware.js'
import { schemas } from '../validators/schemas.js'

const router = Router()

router.use(requireAuth)
router.get('/', validate({ query: schemas.studentQuery }), list)
router.post('/', validate({ body: schemas.studentCreate }), create)
router.get('/:id', validate({ params: schemas.studentIdParams }), get)
router.put('/:id', validate({ params: schemas.studentIdParams, body: schemas.studentUpdate }), update)
router.delete('/:id', validate({ params: schemas.studentIdParams }), remove)

export default router
