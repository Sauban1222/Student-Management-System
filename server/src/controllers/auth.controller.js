import { createHash, randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { env } from '../config/env.js'
import User from '../models/User.js'
import HttpError from '../utils/HttpError.js'
import { clearAuthCookie, createAuthToken, setAuthCookie } from '../utils/auth.js'
import { presentUser, sendSuccess } from '../utils/responses.js'

function finishLogin(res, user, message, statusCode = 200) {
  setAuthCookie(res, createAuthToken(user))
  return sendSuccess(res, { statusCode, message, data: { user: presentUser(user) } })
}

export async function register(req, res) {
  const { fullName, email, password, institutionName, phone } = req.validated.body
  const user = await User.create({
    fullName,
    email,
    password,
    institutionName,
    phone,
    institutionId: new mongoose.Types.ObjectId(),
    role: 'Admin',
  })
  return finishLogin(res, user, 'Account created successfully.', 201)
}

export async function login(req, res) {
  const { email, password } = req.validated.body
  const user = await User.findOne({ email }).select('+password +tokenVersion')
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Email or password is incorrect.')
  }
  return finishLogin(res, user, 'Signed in successfully.')
}

export async function me(req, res) {
  return sendSuccess(res, { data: { user: presentUser(req.user) } })
}

export async function logout(req, res) {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } })
  clearAuthCookie(res)
  return sendSuccess(res, { message: 'Signed out successfully.', data: null })
}

export async function acceptInvitation(req, res) {
  const tokenHash = createHash('sha256').update(req.validated.body.token).digest('hex')
  const user = await User.findOne({
    invitationTokenHash: tokenHash,
    invitationExpiresAt: { $gt: new Date() },
    isActive: false,
  }).select('+invitationTokenHash +invitationExpiresAt +tokenVersion')

  if (!user) throw new HttpError(400, 'Invitation is invalid or has expired.')
  user.password = req.validated.body.password
  user.isActive = true
  user.invitationTokenHash = undefined
  user.invitationExpiresAt = undefined
  await user.save()
  return finishLogin(res, user, 'Invitation accepted. Your account is ready.')
}

export function invitationUrl(token) {
  return `${env.clientUrl.replace(/\/$/, '')}/accept-invitation?token=${encodeURIComponent(token)}`
}