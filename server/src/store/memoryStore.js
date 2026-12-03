import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import HttpError from '../utils/HttpError.js'
import { presentStudent, presentUser } from '../utils/responses.js'

const dataDir = path.resolve(import.meta.dirname, '../../.data')
const storeFile = path.join(dataDir, 'edumanage-store.json')
const isTestEnv = process.env.NODE_ENV === 'test'

const users = []
const students = []
const counters = new Map()
let loaded = false

function newObjectId() {
  return new mongoose.Types.ObjectId().toString()
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function reviveDates(record, dateFields) {
  const copy = { ...record }
  for (const field of dateFields) {
    if (copy[field]) copy[field] = new Date(copy[field])
  }
  return copy
}

function loadStore() {
  if (loaded) return
  loaded = true
  if (isTestEnv) return

  try {
    if (!fs.existsSync(storeFile)) return
    const raw = JSON.parse(fs.readFileSync(storeFile, 'utf8'))
    if (Array.isArray(raw.users)) {
      users.push(...raw.users.map((u) => reviveDates(u, ['createdAt', 'updatedAt', 'invitationExpiresAt'])))
    }
    if (Array.isArray(raw.students)) {
      students.push(...raw.students.map((s) => reviveDates(s, ['enrollmentDate', 'createdAt', 'updatedAt'])))
    }
    if (raw.counters && typeof raw.counters === 'object') {
      for (const [k, v] of Object.entries(raw.counters)) {
        counters.set(k, Number(v) || 0)
      }
    }
  } catch (error) {
    console.warn(`[EduManage] Could not load local store (${error.message}); starting with empty store.`)
  }
}

function saveStore() {
  if (isTestEnv) return
  try {
    fs.mkdirSync(dataDir, { recursive: true })
    const payload = {
      users,
      students,
      counters: Object.fromEntries(counters.entries()),
    }
    const tempFile = `${storeFile}.tmp`
    fs.writeFileSync(tempFile, JSON.stringify(payload, null, 2), 'utf8')
    fs.renameSync(tempFile, storeFile)
  } catch (error) {
    console.warn(`[EduManage] Failed to persist local store: ${error.message}`)
  }
}

export const memoryStore = {
  async createUser({ fullName, email, password, institutionName, phone = '', role = 'User', jobTitle = '', institutionId, isActive = true, invitationTokenHash, invitationExpiresAt }) {
    loadStore()
    const normalizedEmail = email.toLowerCase().trim()
    if (users.some((u) => u.email === normalizedEmail)) {
      throw new HttpError(409, 'A record with that value already exists.', [{ field: 'email', message: 'email must be unique.' }])
    }
    const now = new Date()
    const user = {
      _id: newObjectId(),
      fullName: fullName.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 10),
      role,
      jobTitle,
      institutionName: institutionName.trim(),
      institutionId: (institutionId || newObjectId()).toString(),
      phone: phone || '',
      avatar: '',
      isActive,
      tokenVersion: 0,
      invitationTokenHash,
      invitationExpiresAt,
      createdAt: now,
      updatedAt: now,
    }
    users.push(user)
    saveStore()
    return user
  },

  async findUserByEmail(email) {
    loadStore()
    return users.find((u) => u.email === email.toLowerCase().trim()) || null
  },

  async findUserById(id) {
    loadStore()
    return users.find((u) => u._id === id.toString()) || null
  },

  async comparePassword(user, candidate) {
    return bcrypt.compare(candidate, user.password)
  },

  async incrementTokenVersion(userId) {
    loadStore()
    const user = users.find((u) => u._id === userId.toString())
    if (user) {
      user.tokenVersion = (user.tokenVersion ?? 0) + 1
      user.updatedAt = new Date()
      saveStore()
    }
  },

  async acceptInvitation(tokenHash, password) {
    loadStore()
    const now = new Date()
    const user = users.find(
      (u) => u.invitationTokenHash === tokenHash && u.invitationExpiresAt && u.invitationExpiresAt > now && !u.isActive,
    )
    if (!user) throw new HttpError(400, 'Invitation is invalid or has expired.')
    user.password = await bcrypt.hash(password, 10)
    user.isActive = true
    user.invitationTokenHash = undefined
    user.invitationExpiresAt = undefined
    user.updatedAt = now
    saveStore()
    return user
  },

  async listUsers(institutionId, { page, limit, search, role, isActive }) {
    loadStore()
    const instId = institutionId.toString()
    let list = users.filter((u) => u.institutionId === instId)
    if (role === 'Admin') list = list.filter((u) => u.role === 'Admin')
    else if (role === 'User') list = list.filter((u) => u.role === 'User')
    else if (role) list = list.filter((u) => u.jobTitle === role)

    if (isActive) {
      const activeFlag = isActive === 'true'
      list = list.filter((u) => u.isActive === activeFlag)
    }

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i')
      list = list.filter((u) => pattern.test(u.fullName) || pattern.test(u.email))
    }

    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    const total = list.length
    const paged = list.slice((page - 1) * limit, page * limit)
    return {
      data: paged.map(presentUser),
      meta: { page, limit, total, pages: Math.ceil(total / limit) },
    }
  },

  async getUser(institutionId, id) {
    loadStore()
    const user = users.find((u) => u._id === id.toString() && u.institutionId === institutionId.toString())
    if (!user) throw new HttpError(404, 'User not found.')
    return presentUser(user)
  },

  async updateUser(institutionId, id, updates) {
    loadStore()
    const target = users.find((u) => u._id === id.toString() && u.institutionId === institutionId.toString())
    if (!target) throw new HttpError(404, 'User not found.')

    if (updates.email) {
      const normalized = updates.email.toLowerCase().trim()
      if (users.some((u) => u._id !== target._id && u.email === normalized)) {
        throw new HttpError(409, 'A record with that value already exists.', [{ field: 'email', message: 'email must be unique.' }])
      }
      updates.email = normalized
    }

    if (target.isActive && updates.isActive === false) {
      target.tokenVersion = (target.tokenVersion ?? 0) + 1
    }
    Object.assign(target, updates, { updatedAt: new Date() })
    saveStore()
    return presentUser(target)
  },

  async removeUser(institutionId, id, currentUserId) {
    loadStore()
    const idx = users.findIndex((u) => u._id === id.toString() && u.institutionId === institutionId.toString())
    if (idx === -1) throw new HttpError(404, 'User not found.')
    const target = users[idx]
    if (target._id === currentUserId.toString()) {
      throw new HttpError(400, 'You cannot remove your own account.')
    }
    if (target.role === 'Admin') {
      const activeAdmins = users.filter((u) => u.institutionId === institutionId.toString() && u.role === 'Admin' && u.isActive).length
      if (activeAdmins <= 1) {
        throw new HttpError(400, 'The last active administrator cannot be removed.')
      }
    }
    users.splice(idx, 1)
    saveStore()
    return { id: target._id }
  },

  async updateProfile(userId, updates) {
    loadStore()
    const target = users.find((u) => u._id === userId.toString())
    if (!target) throw new HttpError(404, 'User not found.')
    if (updates.email) {
      const normalized = updates.email.toLowerCase().trim()
      if (users.some((u) => u._id !== target._id && u.email === normalized)) {
        throw new HttpError(409, 'A record with that value already exists.', [{ field: 'email', message: 'email must be unique.' }])
      }
      updates.email = normalized
    }
    Object.assign(target, updates, { updatedAt: new Date() })
    if (updates.institutionName) {
      for (const u of users) {
        if (u.institutionId === target.institutionId && u._id !== target._id) {
          u.institutionName = updates.institutionName
        }
      }
    }
    saveStore()
    return presentUser(target)
  },

  async listStudents(institutionId, query) {
    loadStore()
    const instId = institutionId.toString()
    let list = students.filter((s) => s.institutionId === instId)
    if (query.department) list = list.filter((s) => s.department === query.department)
    if (query.course) list = list.filter((s) => s.course === query.course)
    if (query.year) list = list.filter((s) => s.year === query.year)
    if (query.status) list = list.filter((s) => s.status === query.status)
    if (query.enrollmentFrom) {
      const fromTime = new Date(`${query.enrollmentFrom}T00:00:00.000Z`).getTime()
      list = list.filter((s) => new Date(s.enrollmentDate).getTime() >= fromTime)
    }
    if (query.enrollmentTo) {
      const endDate = new Date(`${query.enrollmentTo}T00:00:00.000Z`)
      endDate.setUTCDate(endDate.getUTCDate() + 1)
      const toTime = endDate.getTime()
      list = list.filter((s) => new Date(s.enrollmentDate).getTime() < toTime)
    }
    if (query.search) {
      const pattern = new RegExp(escapeRegex(query.search), 'i')
      list = list.filter(
        (s) =>
          pattern.test(s.fullName) ||
          pattern.test(s.studentId) ||
          pattern.test(s.email) ||
          pattern.test(s.department) ||
          pattern.test(s.course),
      )
    }

    const sortFieldMap = {
      name: 'fullName',
      studentId: 'studentId',
      department: 'department',
      enrollmentDate: 'enrollmentDate',
      status: 'status',
    }
    const sortKey = sortFieldMap[query.sortBy] || 'enrollmentDate'
    const dir = query.sortOrder === 'asc' ? 1 : -1
    list.sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      let cmp = 0
      if (sortKey === 'enrollmentDate') {
        cmp = new Date(av).getTime() - new Date(bv).getTime()
      } else {
        cmp = String(av).localeCompare(String(bv))
      }
      if (cmp !== 0) return cmp * dir
      return a._id.localeCompare(b._id)
    })

    const total = list.length
    const skip = (query.page - 1) * query.limit
    const paged = list.slice(skip, skip + query.limit)
    return {
      data: paged.map(presentStudent),
      meta: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
    }
  },

  async getStudent(institutionId, id) {
    loadStore()
    const instId = institutionId.toString()
    const student = students.find((s) => s.institutionId === instId && (s._id === id || s.studentId === id))
    if (!student) throw new HttpError(404, 'Student not found.')
    return presentStudent(student)
  },

  async createStudent(institutionId, data) {
    loadStore()
    const instId = institutionId.toString()
    const normalizedEmail = data.email.toLowerCase().trim()
    if (students.some((s) => s.institutionId === instId && s.email === normalizedEmail)) {
      throw new HttpError(409, 'A record with that value already exists.', [{ field: 'email', message: 'email must be unique.' }])
    }

    const nextSeq = (counters.get(instId) || 24000) + 1
    counters.set(instId, nextSeq)

    const now = new Date()
    const student = {
      _id: newObjectId(),
      studentId: `EDU-${String(nextSeq).padStart(5, '0')}`,
      institutionId: instId,
      fullName: (data.fullName ?? data.name).trim(),
      email: normalizedEmail,
      phone: data.phone || '',
      gender: data.gender || '',
      department: data.department.trim(),
      course: data.course.trim(),
      enrollmentDate: new Date(`${data.enrollmentDate}T00:00:00.000Z`),
      status: data.status || 'Active',
      year: data.year || '',
      location: data.location || '',
      address: data.address || '',
      createdAt: now,
      updatedAt: now,
    }
    students.push(student)
    saveStore()
    return presentStudent(student)
  },

  async updateStudent(institutionId, id, data) {
    loadStore()
    const instId = institutionId.toString()
    const student = students.find((s) => s.institutionId === instId && (s._id === id || s.studentId === id))
    if (!student) throw new HttpError(404, 'Student not found.')

    const { name, ...fields } = data
    const updates = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
    if (name && !updates.fullName) updates.fullName = name
    if (updates.enrollmentDate) updates.enrollmentDate = new Date(`${updates.enrollmentDate}T00:00:00.000Z`)
    if (updates.email) {
      const normalized = updates.email.toLowerCase().trim()
      if (students.some((s) => s.institutionId === instId && s._id !== student._id && s.email === normalized)) {
        throw new HttpError(409, 'A record with that value already exists.', [{ field: 'email', message: 'email must be unique.' }])
      }
      updates.email = normalized
    }

    Object.assign(student, updates, { updatedAt: new Date() })
    saveStore()
    return presentStudent(student)
  },

  async deleteStudent(institutionId, id) {
    loadStore()
    const instId = institutionId.toString()
    const idx = students.findIndex((s) => s.institutionId === instId && (s._id === id || s.studentId === id))
    if (idx === -1) throw new HttpError(404, 'Student not found.')
    const [removed] = students.splice(idx, 1)
    saveStore()
    return presentStudent(removed)
  },

  getAllInstitutionStudents(institutionId) {
    loadStore()
    const instId = institutionId.toString()
    return students.filter((s) => s.institutionId === instId)
  },
}
