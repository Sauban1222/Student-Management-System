import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import HttpError from '../utils/HttpError.js'
import { presentStudent, presentUser } from '../utils/responses.js'

const users = []
const students = []
const counters = new Map()
let seeded = false

function newObjectId() {
  return new mongoose.Types.ObjectId().toString()
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function daysAgoDate(daysAgo) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date
}

function ensureSeeded() {
  if (seeded) return
  seeded = true

  const institutionId = newObjectId()
  const institutionName = 'Northstar University'
  const demoPasswordHash = bcrypt.hashSync('Password123!', 10)
  const now = new Date()

  users.push(
    {
      _id: newObjectId(),
      fullName: 'Alex Morgan',
      email: 'alex.morgan@northstar.edu',
      password: demoPasswordHash,
      role: 'Admin',
      jobTitle: '',
      institutionName,
      institutionId,
      phone: '+1 (415) 555-0101',
      avatar: '',
      isActive: true,
      tokenVersion: 0,
      createdAt: daysAgoDate(35),
      updatedAt: now,
    },
    {
      _id: newObjectId(),
      fullName: 'Jamie Chen',
      email: 'jamie.chen@northstar.edu',
      password: demoPasswordHash,
      role: 'User',
      jobTitle: 'Registrar',
      institutionName,
      institutionId,
      phone: '+1 (415) 555-0102',
      avatar: '',
      isActive: true,
      tokenVersion: 0,
      createdAt: daysAgoDate(28),
      updatedAt: now,
    },
    {
      _id: newObjectId(),
      fullName: 'Taylor Brooks',
      email: 'taylor.brooks@northstar.edu',
      password: demoPasswordHash,
      role: 'User',
      jobTitle: 'Faculty',
      institutionName,
      institutionId,
      phone: '+1 (415) 555-0103',
      avatar: '',
      isActive: true,
      tokenVersion: 0,
      createdAt: daysAgoDate(20),
      updatedAt: now,
    },
    {
      _id: newObjectId(),
      fullName: 'Sam Rivera',
      email: 'sam.rivera@northstar.edu',
      password: demoPasswordHash,
      role: 'User',
      jobTitle: 'Faculty',
      institutionName,
      institutionId,
      phone: '',
      avatar: '',
      isActive: false,
      tokenVersion: 0,
      createdAt: daysAgoDate(5),
      updatedAt: now,
    },
  )

  const seedStudents = [
    { studentId: 'EDU-24081', fullName: 'Olivia Rhye', email: 'olivia.rhye@northstar.edu', department: 'Engineering', course: 'Computer Science', status: 'Active', year: 'Year 2', phone: '+1 (415) 555-0132', gender: 'Female', location: 'San Francisco, CA', address: '420 Market St, San Francisco, CA', daysAgo: 1 },
    { studentId: 'EDU-24080', fullName: 'Phoenix Baker', email: 'phoenix.baker@northstar.edu', department: 'Business', course: 'Business Administration', status: 'Active', year: 'Year 3', phone: '+1 (415) 555-0141', gender: 'Non-binary', location: 'Oakland, CA', address: '1800 Broadway, Oakland, CA', daysAgo: 3 },
    { studentId: 'EDU-24079', fullName: 'Lana Steiner', email: 'lana.steiner@northstar.edu', department: 'Design', course: 'Visual Communication', status: 'Active', year: 'Year 1', phone: '+1 (415) 555-0198', gender: 'Female', location: 'San Jose, CA', address: '215 Almaden Blvd, San Jose, CA', daysAgo: 5 },
    { studentId: 'EDU-24078', fullName: 'Demi Wilkinson', email: 'demi.wilkinson@northstar.edu', department: 'Engineering', course: 'Data Science', status: 'Inactive', year: 'Year 2', phone: '+1 (415) 555-0127', gender: 'Female', location: 'Berkeley, CA', address: '2450 Shattuck Ave, Berkeley, CA', daysAgo: 8 },
    { studentId: 'EDU-24077', fullName: 'Candice Wu', email: 'candice.wu@northstar.edu', department: 'Arts & Humanities', course: 'English Literature', status: 'Active', year: 'Year 4', phone: '+1 (415) 555-0173', gender: 'Female', location: 'Palo Alto, CA', address: '540 University Ave, Palo Alto, CA', daysAgo: 11 },
    { studentId: 'EDU-24076', fullName: 'Natali Craig', email: 'natali.craig@northstar.edu', department: 'Business', course: 'Marketing', status: 'Active', year: 'Year 1', phone: '+1 (415) 555-0166', gender: 'Female', location: 'Fremont, CA', address: '39100 Paseo Padre Pkwy, Fremont, CA', daysAgo: 14 },
    { studentId: 'EDU-24075', fullName: 'Drew Cano', email: 'drew.cano@northstar.edu', department: 'Sciences', course: 'Environmental Science', status: 'Pending', year: 'Year 2', phone: '+1 (415) 555-0119', gender: 'Male', location: 'Sacramento, CA', address: '910 Capitol Mall, Sacramento, CA', daysAgo: 17 },
    { studentId: 'EDU-24074', fullName: 'Orlando Diggs', email: 'orlando.diggs@northstar.edu', department: 'Engineering', course: 'Computer Science', status: 'Active', year: 'Year 3', phone: '+1 (415) 555-0155', gender: 'Male', location: 'San Francisco, CA', address: '710 Mission St, San Francisco, CA', daysAgo: 21 },
    { studentId: 'EDU-24073', fullName: 'Andi Lane', email: 'andi.lane@northstar.edu', department: 'Design', course: 'Product Design', status: 'Active', year: 'Year 1', phone: '+1 (415) 555-0195', gender: 'Female', location: 'San Mateo, CA', address: '120 E 3rd Ave, San Mateo, CA', daysAgo: 25 },
    { studentId: 'EDU-24072', fullName: 'Kate Morrison', email: 'kate.morrison@northstar.edu', department: 'Sciences', course: 'Biology', status: 'Inactive', year: 'Year 4', phone: '+1 (415) 555-0184', gender: 'Female', location: 'Daly City, CA', address: '88 Gellert Blvd, Daly City, CA', daysAgo: 28 },
  ]

  for (const item of seedStudents) {
    const createdAt = daysAgoDate(item.daysAgo)
    students.push({
      _id: newObjectId(),
      studentId: item.studentId,
      institutionId,
      fullName: item.fullName,
      email: item.email,
      phone: item.phone,
      gender: item.gender,
      department: item.department,
      course: item.course,
      enrollmentDate: new Date(`${createdAt.toISOString().slice(0, 10)}T00:00:00.000Z`),
      status: item.status,
      year: item.year,
      location: item.location,
      address: item.address,
      createdAt,
      updatedAt: createdAt,
    })
  }

  counters.set(institutionId, 24081)
}

export const memoryStore = {
  async createUser({ fullName, email, password, institutionName, phone = '', role = 'User', jobTitle = '', institutionId, isActive = true, invitationTokenHash, invitationExpiresAt }) {
    ensureSeeded()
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
    return user
  },

  async findUserByEmail(email) {
    ensureSeeded()
    return users.find((u) => u.email === email.toLowerCase().trim()) || null
  },

  async findUserById(id) {
    ensureSeeded()
    return users.find((u) => u._id === id.toString()) || null
  },

  async comparePassword(user, candidate) {
    return bcrypt.compare(candidate, user.password)
  },

  async incrementTokenVersion(userId) {
    ensureSeeded()
    const user = users.find((u) => u._id === userId.toString())
    if (user) {
      user.tokenVersion = (user.tokenVersion ?? 0) + 1
      user.updatedAt = new Date()
    }
  },

  async acceptInvitation(tokenHash, password) {
    ensureSeeded()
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
    return user
  },

  async listUsers(institutionId, { page, limit, search, role, isActive }) {
    ensureSeeded()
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
    ensureSeeded()
    const user = users.find((u) => u._id === id.toString() && u.institutionId === institutionId.toString())
    if (!user) throw new HttpError(404, 'User not found.')
    return presentUser(user)
  },

  async updateUser(institutionId, id, updates) {
    ensureSeeded()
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
    return presentUser(target)
  },

  async removeUser(institutionId, id, currentUserId) {
    ensureSeeded()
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
    return { id: target._id }
  },

  async updateProfile(userId, updates) {
    ensureSeeded()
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
    return presentUser(target)
  },

  async listStudents(institutionId, query) {
    ensureSeeded()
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
    ensureSeeded()
    const instId = institutionId.toString()
    const student = students.find((s) => s.institutionId === instId && (s._id === id || s.studentId === id))
    if (!student) throw new HttpError(404, 'Student not found.')
    return presentStudent(student)
  },

  async createStudent(institutionId, data) {
    ensureSeeded()
    const instId = institutionId.toString()
    const normalizedEmail = data.email.toLowerCase().trim()
    if (students.some((s) => s.institutionId === instId && s.email === normalizedEmail)) {
      throw new HttpError(409, 'A record with that value already exists.', [{ field: 'email', message: 'email must be unique.' }])
    }

    const nextSeq = (counters.get(instId) || 0) + 1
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
    return presentStudent(student)
  },

  async updateStudent(institutionId, id, data) {
    ensureSeeded()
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
    return presentStudent(student)
  },

  async deleteStudent(institutionId, id) {
    ensureSeeded()
    const instId = institutionId.toString()
    const idx = students.findIndex((s) => s.institutionId === instId && (s._id === id || s.studentId === id))
    if (idx === -1) throw new HttpError(404, 'Student not found.')
    const [removed] = students.splice(idx, 1)
    return presentStudent(removed)
  },

  getAllInstitutionStudents(institutionId) {
    ensureSeeded()
    const instId = institutionId.toString()
    return students.filter((s) => s.institutionId === instId)
  },
}
