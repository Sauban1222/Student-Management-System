import { createHash, randomBytes } from 'node:crypto'
import { isDatabaseConnected } from '../config/database.js'
import User from '../models/User.js'
import { memoryStore } from '../store/memoryStore.js'
import HttpError from '../utils/HttpError.js'
import { presentUser, sendSuccess } from '../utils/responses.js'
import { invitationUrl } from './auth.controller.js'

function isSelf(targetId, currentUser) {
  return targetId.toString() === currentUser._id.toString()
}

export async function list(req, res) {
  if (!isDatabaseConnected()) {
    const result = await memoryStore.listUsers(req.user.institutionId, req.validated.query)
    return sendSuccess(res, result)
  }

  const { page, limit, search, role, isActive } = req.validated.query
  const filter = { institutionId: req.user.institutionId }
  if (role === 'Admin') filter.role = 'Admin'
  else if (role === 'User') filter.role = 'User'
  else if (role) filter.jobTitle = role
  if (isActive) filter.isActive = isActive === 'true'
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(escaped, 'i')
    filter.$or = [{ fullName: pattern }, { email: pattern }]
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ])
  return sendSuccess(res, {
    data: users.map(presentUser),
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  })
}

export async function get(req, res) {
  if (!isDatabaseConnected()) {
    const user = await memoryStore.getUser(req.user.institutionId, req.validated.params.id)
    return sendSuccess(res, { data: user })
  }

  const user = await User.findOne({ _id: req.validated.params.id, institutionId: req.user.institutionId })
  if (!user) throw new HttpError(404, 'User not found.')
  return sendSuccess(res, { data: presentUser(user) })
}

export async function update(req, res) {
  const updates = Object.fromEntries(
    Object.entries(req.validated.body).filter(([, value]) => value !== undefined),
  )

  if (!isDatabaseConnected()) {
    const user = await memoryStore.updateUser(req.user.institutionId, req.validated.params.id, updates)
    return sendSuccess(res, { message: 'User updated successfully.', data: user })
  }

  const target = await User.findOne({
    _id: req.validated.params.id,
    institutionId: req.user.institutionId,
  }).select('+tokenVersion')
  if (!target) throw new HttpError(404, 'User not found.')

  if (target.isActive && updates.isActive === false) {
    target.tokenVersion = (target.tokenVersion ?? 0) + 1
  }
  Object.assign(target, updates)
  await target.save()
  return sendSuccess(res, { message: 'User updated successfully.', data: presentUser(target) })
}

export async function remove(req, res) {
  if (!isDatabaseConnected()) {
    const removed = await memoryStore.removeUser(req.user.institutionId, req.validated.params.id, req.user._id)
    return sendSuccess(res, { message: 'User removed successfully.', data: removed })
  }

  const target = await User.findOne({
    _id: req.validated.params.id,
    institutionId: req.user.institutionId,
  })
  if (!target) throw new HttpError(404, 'User not found.')
  if (isSelf(target._id, req.user)) throw new HttpError(400, 'You cannot remove your own account.')
  if (target.role === 'Admin') {
    const administrators = await User.countDocuments({ institutionId: req.user.institutionId, role: 'Admin', isActive: true })
    if (administrators <= 1) throw new HttpError(400, 'The last active administrator cannot be removed.')
  }
  await target.deleteOne()
  return sendSuccess(res, { message: 'User removed successfully.', data: { id: target._id.toString() } })
}

export async function invite(req, res) {
  const { fullName, email, role: jobTitle } = req.validated.body
  const token = randomBytes(32).toString('base64url')
  const invitationTokenHash = createHash('sha256').update(token).digest('hex')
  const invitationExpiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000)

  const user = isDatabaseConnected()
    ? await User.create({
        fullName,
        email,
        password: randomBytes(32).toString('base64url'),
        role: 'User',
        jobTitle,
        institutionName: req.user.institutionName,
        institutionId: req.user.institutionId,
        isActive: false,
        invitationTokenHash,
        invitationExpiresAt,
      })
    : await memoryStore.createUser({
        fullName,
        email,
        password: randomBytes(32).toString('base64url'),
        role: 'User',
        jobTitle,
        institutionName: req.user.institutionName,
        institutionId: req.user.institutionId,
        isActive: false,
        invitationTokenHash,
        invitationExpiresAt,
      })

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Invitation link created. Share it securely with the team member; no email was sent.',
    data: {
      user: presentUser(user),
      invitationUrl: invitationUrl(token, req),
      expiresAt: user.invitationExpiresAt,
    },
  })
}

export async function getProfile(req, res) {
  return sendSuccess(res, { data: { user: presentUser(req.user) } })
}

export async function updateProfile(req, res) {
  const updates = Object.fromEntries(
    Object.entries(req.validated.body).filter(([, value]) => value !== undefined),
  )

  if (!isDatabaseConnected()) {
    const user = await memoryStore.updateProfile(req.user._id, updates)
    return sendSuccess(res, { message: 'Profile updated successfully.', data: { user } })
  }

  Object.assign(req.user, updates)
  await req.user.save()

  if (updates.institutionName) {
    await User.updateMany(
      { institutionId: req.user.institutionId, _id: { $ne: req.user._id } },
      { $set: { institutionName: updates.institutionName } },
    )
  }

  return sendSuccess(res, { message: 'Profile updated successfully.', data: { user: presentUser(req.user) } })
}
