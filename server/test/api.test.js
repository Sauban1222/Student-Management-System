import assert from 'node:assert/strict'
import { after, before, beforeEach, test } from 'node:test'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import request from 'supertest'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-only-secret-with-at-least-thirty-two-characters'
process.env.CLIENT_URL = 'http://localhost:5173'

let memoryServer
let app
let User
let Student

const adminCredentials = {
  name: 'Alex Morgan',
  email: 'alex@northstar.edu',
  password: 'secure-password-123',
  institution: 'Northstar University',
}

before(async () => {
  memoryServer = await MongoMemoryServer.create()
  process.env.MONGODB_URI = memoryServer.getUri('edumanage-test')
  const [appModule, userModule, studentModule] = await Promise.all([
    import('../src/app.js'),
    import('../src/models/User.js'),
    import('../src/models/Student.js'),
  ])
  app = appModule.default
  User = userModule.default
  Student = studentModule.default
  await mongoose.connect(process.env.MONGODB_URI)
  await Promise.all([User.syncIndexes(), Student.syncIndexes()])
})

beforeEach(async () => {
  await mongoose.connection.dropDatabase()
  await Promise.all([User.syncIndexes(), Student.syncIndexes()])
})

after(async () => {
  await mongoose.disconnect()
  await memoryServer?.stop()
})

async function createAdmin(overrides = {}) {
  const agent = request.agent(app)
  const response = await agent.post('/api/auth/register').send({ ...adminCredentials, ...overrides })
  assert.equal(response.status, 201, JSON.stringify(response.body))
  return { agent, user: response.body.data.user }
}

function studentPayload(overrides = {}) {
  return {
    name: 'Olivia Rhye',
    email: 'olivia@northstar.edu',
    department: 'Engineering',
    course: 'Computer Science',
    enrollmentDate: '2026-08-12',
    status: 'Active',
    year: 'Year 2',
    phone: '+1 415 555 0132',
    location: 'San Francisco, CA',
    ...overrides,
  }
}

test('MongoDB memory instance connects through Mongoose', () => {
  assert.equal(mongoose.connection.readyState, 1)
  assert.equal(mongoose.connection.name, 'edumanage-test')
})

test('registration hashes the password, creates an institution admin, and returns a secure cookie', async () => {
  const response = await request(app).post('/api/auth/register').send(adminCredentials)
  assert.equal(response.status, 201)
  assert.equal(response.body.data.user.systemRole, 'Admin')
  assert.equal(response.body.data.user.name, adminCredentials.name)
  assert.equal(JSON.stringify(response.body).includes('password'), false)
  assert.match(response.headers['set-cookie'][0], /HttpOnly/i)
  const storedUser = await User.findOne({ email: adminCredentials.email }).select('+password')
  assert.notEqual(storedUser.password, adminCredentials.password)
  assert.equal(await storedUser.comparePassword(adminCredentials.password), true)
})

test('registration rejects duplicate emails and caller-supplied roles', async () => {
  await createAdmin()
  const duplicate = await request(app).post('/api/auth/register').send(adminCredentials)
  assert.equal(duplicate.status, 409)
  const escalated = await request(app).post('/api/auth/register').send({
    ...adminCredentials,
    email: 'escalation@northstar.edu',
    role: 'Admin',
  })
  assert.equal(escalated.status, 400)
  assert.equal(await User.countDocuments(), 1)
})

test('login accepts correct credentials and rejects incorrect credentials', async () => {
  await createAdmin()
  const valid = await request(app).post('/api/auth/login').send({
    email: adminCredentials.email.toUpperCase(),
    password: adminCredentials.password,
  })
  assert.equal(valid.status, 200)
  assert.match(valid.headers['set-cookie'][0], /edumanage_session/)
  const invalid = await request(app).post('/api/auth/login').send({
    email: adminCredentials.email,
    password: 'wrong-password',
  })
  assert.equal(invalid.status, 401)
  assert.equal(invalid.body.success, false)
})

test('private endpoints reject unauthenticated requests and health checks report MongoDB state', async () => {
  const [students, stats, health] = await Promise.all([
    request(app).get('/api/students'),
    request(app).get('/api/dashboard/stats'),
    request(app).get('/api/health'),
  ])
  assert.equal(students.status, 401)
  assert.equal(stats.status, 401)
  assert.equal(health.status, 200)
  assert.equal(health.body.data.database, 'mongodb')
})

test('GET /api/auth/me returns the authenticated user without sensitive fields', async () => {
  const { agent, user } = await createAdmin()
  const response = await agent.get('/api/auth/me')
  assert.equal(response.status, 200)
  assert.equal(response.body.data.user.id, user.id)
  assert.equal('password' in response.body.data.user, false)
})

test('logout revokes the current JWT and clears its cookie', async () => {
  const { agent } = await createAdmin()
  const logout = await agent.post('/api/auth/logout')
  assert.equal(logout.status, 200)
  assert.match(logout.headers['set-cookie'][0], /Max-Age=0|Expires=/i)
  const me = await agent.get('/api/auth/me')
  assert.equal(me.status, 401)
})

test('expired JWTs are rejected by protected endpoints', async () => {
  const { user } = await createAdmin()
  const token = jwt.sign(
    { sub: user.id, tokenVersion: 0 },
    process.env.JWT_SECRET,
    { expiresIn: -1, algorithm: 'HS256' },
  )
  const response = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${token}`)

  assert.equal(response.status, 401)
  assert.match(response.body.message, /expired/i)
})

test('students can be created, listed, retrieved, updated, and deleted', async () => {
  const { agent } = await createAdmin()
  const created = await agent.post('/api/students').send(studentPayload())
  assert.equal(created.status, 201, JSON.stringify(created.body))
  assert.equal(created.body.data.id, 'EDU-00001')
  assert.equal(created.body.data.name, 'Olivia Rhye')
  assert.equal(created.body.data.enrollmentDate, '2026-08-12')
  assert.equal('mongoId' in created.body.data, false)
  assert.equal('institutionId' in created.body.data, false)

  const listed = await agent.get('/api/students')
  assert.equal(listed.status, 200)
  assert.equal(listed.body.data.length, 1)
  assert.equal(listed.body.meta.total, 1)

  const retrieved = await agent.get(`/api/students/${created.body.data.id}`)
  assert.equal(retrieved.status, 200)
  assert.equal(retrieved.body.data.email, 'olivia@northstar.edu')

  const updated = await agent.put(`/api/students/${created.body.data.id}`).send({
    name: 'Olivia Morgan',
    status: 'Inactive',
  })
  assert.equal(updated.status, 200, JSON.stringify(updated.body))
  assert.equal(updated.body.data.name, 'Olivia Morgan')
  assert.equal(updated.body.data.status, 'Inactive')

  const deleted = await agent.delete(`/api/students/${created.body.data.id}`)
  assert.equal(deleted.status, 200)
  assert.equal((await agent.get('/api/students')).body.meta.total, 0)
})

test('student IDs are generated uniquely per institution and client-supplied IDs are rejected', async () => {
  const { agent } = await createAdmin()
  const first = await agent.post('/api/students').send(studentPayload())
  const second = await agent.post('/api/students').send(studentPayload({
    name: 'Phoenix Baker',
    email: 'phoenix@northstar.edu',
  }))
  assert.equal(first.body.data.id, 'EDU-00001')
  assert.equal(second.body.data.id, 'EDU-00002')

  const stored = await Student.findOne({ studentId: first.body.data.id })
  await assert.rejects(
    Student.create({
      studentId: first.body.data.id,
      institutionId: stored.institutionId,
      fullName: 'Duplicate Student ID',
      email: 'duplicate-id@northstar.edu',
      department: 'Engineering',
      course: 'Computer Science',
      enrollmentDate: new Date('2026-08-12T00:00:00.000Z'),
    }),
    (error) => error.code === 11000,
  )

  const suppliedId = await agent.post('/api/students').send(studentPayload({
    name: 'Drew Cano',
    email: 'drew@northstar.edu',
    studentId: first.body.data.id,
  }))
  assert.equal(suppliedId.status, 400)
})

test('student search supports partial case-insensitive matches across searchable fields', async () => {
  const { agent } = await createAdmin()
  await agent.post('/api/students').send(studentPayload())
  await agent.post('/api/students').send(studentPayload({
    name: 'Phoenix Baker', email: 'phoenix@northstar.edu', department: 'Business', course: 'Marketing', status: 'Pending',
  }))
  await agent.post('/api/students').send(studentPayload({
    name: 'Lana Steiner', email: 'lana@northstar.edu', department: 'Design', course: 'Product Design',
  }))

  const nameSearch = await agent.get('/api/students?search=%20PHOEN')
  assert.equal(nameSearch.body.meta.total, 1)
  assert.equal(nameSearch.body.data[0].name, 'Phoenix Baker')
  assert.equal((await agent.get('/api/students?search=EDU-0000')).body.meta.total, 3)
  assert.equal((await agent.get('/api/students?search=NORTHSTAR.EDU')).body.meta.total, 3)
  assert.equal((await agent.get('/api/students?search=computer')).body.meta.total, 1)
  assert.equal((await agent.get('/api/students?search=design')).body.meta.total, 1)
  assert.equal((await agent.get('/api/students?search=%2E%2A')).body.meta.total, 0)
  assert.equal((await agent.get('/api/students?search=%20')).body.meta.total, 3)
})

test('student filters combine department, course, status, academic year, and enrollment date range', async () => {
  const { agent } = await createAdmin()
  await agent.post('/api/students').send(studentPayload())
  await agent.post('/api/students').send(studentPayload({
    name: 'Phoenix Baker', email: 'phoenix@northstar.edu', department: 'Business', course: 'Marketing', status: 'Pending',
    enrollmentDate: '2026-09-10', year: 'Year 1',
  }))
  await agent.post('/api/students').send(studentPayload({
    name: 'Lana Steiner', email: 'lana@northstar.edu', department: 'Engineering', course: 'Data Science',
    enrollmentDate: '2026-10-10', year: 'Year 2',
  }))

  const combined = await agent.get('/api/students?department=Engineering&course=Computer%20Science&status=Active&year=Year%202&enrollmentFrom=2026-08-01&enrollmentTo=2026-08-31')
  assert.equal(combined.status, 200, JSON.stringify(combined.body))
  assert.equal(combined.body.meta.total, 1)
  assert.equal(combined.body.data[0].name, 'Olivia Rhye')

  const dateRange = await agent.get('/api/students?enrollmentFrom=2026-09-01&enrollmentTo=2026-10-31')
  assert.equal(dateRange.body.meta.total, 2)
  const noResults = await agent.get('/api/students?department=Engineering&status=Pending')
  assert.equal(noResults.body.meta.total, 0)
  assert.equal(noResults.body.meta.pages, 0)
})

test('student pagination and sorting are server-side, stable, and validated', async () => {
  const { agent } = await createAdmin()
  await agent.post('/api/students').send(studentPayload())
  await agent.post('/api/students').send(studentPayload({
    name: 'Phoenix Baker', email: 'phoenix@northstar.edu', department: 'Business', course: 'Marketing',
  }))
  await agent.post('/api/students').send(studentPayload({
    name: 'Lana Steiner', email: 'lana@northstar.edu', department: 'Design', course: 'Product Design',
  }))

  const firstPage = await agent.get('/api/students?page=1&limit=2&sortBy=name&sortOrder=asc')
  assert.deepEqual(firstPage.body.data.map((student) => student.name), ['Lana Steiner', 'Olivia Rhye'])
  assert.deepEqual(firstPage.body.meta, { page: 1, limit: 2, total: 3, pages: 2 })
  const lastPage = await agent.get('/api/students?page=2&limit=2&sortBy=name&sortOrder=asc')
  assert.deepEqual(lastPage.body.data.map((student) => student.name), ['Phoenix Baker'])
  const descending = await agent.get('/api/students?sortBy=studentId&sortOrder=desc')
  assert.deepEqual(descending.body.data.map((student) => student.id), ['EDU-00003', 'EDU-00002', 'EDU-00001'])

  assert.equal((await agent.get('/api/students?page=0')).status, 400)
  assert.equal((await agent.get('/api/students?limit=101')).status, 400)
  assert.equal((await agent.get('/api/students?sortBy=password')).status, 400)
  assert.equal((await agent.get('/api/students?sortOrder=random')).status, 400)
  assert.equal((await agent.get('/api/students?enrollmentFrom=2026-10-01&enrollmentTo=2026-09-01')).status, 400)
})

test('missing and invalid student data and nonexistent records receive safe errors', async () => {
  const { agent } = await createAdmin()
  const missing = await agent.post('/api/students').send({ name: 'A' })
  assert.equal(missing.status, 400)
  const invalidEmail = await agent.post('/api/students').send(studentPayload({ email: 'not-an-email' }))
  assert.equal(invalidEmail.status, 400)
  const invalidDate = await agent.post('/api/students').send(studentPayload({ enrollmentDate: '2026-02-30' }))
  assert.equal(invalidDate.status, 400)

  const created = await agent.post('/api/students').send(studentPayload())
  const invalidUpdate = await agent.put(`/api/students/${created.body.data.id}`).send({ email: 'still-not-an-email' })
  assert.equal(invalidUpdate.status, 400)
  assert.equal((await agent.get(`/api/students/${created.body.data.id}`)).body.data.email, 'olivia@northstar.edu')

  const nonexistentId = 'EDU-99999'
  assert.equal((await agent.get(`/api/students/${nonexistentId}`)).status, 404)
  assert.equal((await agent.put(`/api/students/${nonexistentId}`).send({ name: 'No Record' })).status, 404)
  assert.equal((await agent.delete(`/api/students/${nonexistentId}`)).status, 404)
})

test('students cannot be read, updated, or deleted across institution boundaries', async () => {
  const first = await createAdmin()
  const second = await createAdmin({ email: 'second@another.edu', institution: 'Another College' })
  const created = await first.agent.post('/api/students').send(studentPayload())
  const secondStudent = await second.agent.post('/api/students').send(studentPayload())
  assert.equal(secondStudent.body.data.id, created.body.data.id)
  const firstAdmin = await User.findById(first.user.id)
  const stored = await Student.findOne({ studentId: created.body.data.id, institutionId: firstAdmin.institutionId })
  const firstStudentMongoId = stored._id.toString()

  assert.equal((await second.agent.get(`/api/students/${firstStudentMongoId}`)).status, 404)
  assert.equal((await second.agent.put(`/api/students/${firstStudentMongoId}`).send({ name: 'Unauthorized Update' })).status, 404)
  assert.equal((await second.agent.delete(`/api/students/${firstStudentMongoId}`)).status, 404)
  assert.equal((await first.agent.get(`/api/students/${created.body.data.id}`)).body.data.name, 'Olivia Rhye')
})

test('student search, department/status filters, and pagination return matching metadata', async () => {
  const { agent } = await createAdmin()
  await agent.post('/api/students').send(studentPayload())
  await agent.post('/api/students').send(studentPayload({
    name: 'Phoenix Baker', email: 'phoenix@northstar.edu', department: 'Business', course: 'Marketing', status: 'Pending',
  }))
  await agent.post('/api/students').send(studentPayload({
    name: 'Lana Steiner', email: 'lana@northstar.edu', department: 'Design', course: 'Product Design',
  }))

  const filters = await agent.get('/api/students?department=Engineering&status=Active')
  assert.equal(filters.body.meta.total, 1)
  const page = await agent.get('/api/students?page=2&limit=2')
  assert.equal(page.body.data.length, 1)
  assert.deepEqual(page.body.meta, { page: 2, limit: 2, total: 3, pages: 2 })
})

test('student email uniqueness is scoped to an institution', async () => {
  const { agent } = await createAdmin()
  await agent.post('/api/students').send(studentPayload())
  const duplicate = await agent.post('/api/students').send(studentPayload({
    name: 'Olivia Again',
    course: 'Data Science',
  }))
  assert.equal(duplicate.status, 409)
})

test('students cannot be read across institution boundaries', async () => {
  const first = await createAdmin()
  const second = await createAdmin({ email: 'second@another.edu', institution: 'Another College' })
  const created = await first.agent.post('/api/students').send(studentPayload())
  const response = await second.agent.get(`/api/students/${created.body.data.id}`)
  assert.equal(response.status, 404)
  assert.equal((await second.agent.get('/api/students')).body.meta.total, 0)
})

test('invalid student IDs and malformed or incomplete payloads receive validation errors', async () => {
  const { agent } = await createAdmin()
  const invalidId = await agent.get('/api/students/not-a-mongo-id')
  assert.equal(invalidId.status, 400)
  assert.equal(invalidId.body.success, false)
  const invalidBody = await agent.post('/api/students').send({ name: 'A' })
  assert.equal(invalidBody.status, 400)
  assert.ok(invalidBody.body.errors.length > 0)
})

test('dashboard statistics report real tenant-scoped counts, departments, and recent registrations', async () => {
  const { agent } = await createAdmin()
  await agent.post('/api/students').send(studentPayload())
  await agent.post('/api/students').send(studentPayload({
    name: 'Demi Wilkinson', email: 'demi@northstar.edu', status: 'Inactive', department: 'Engineering',
  }))
  await agent.post('/api/students').send(studentPayload({
    name: 'Drew Cano', email: 'drew@northstar.edu', status: 'Pending', department: 'Sciences',
  }))
  const response = await agent.get('/api/dashboard/stats')
  assert.equal(response.status, 200)
  assert.equal(response.body.data.totalStudents, 3)
  assert.equal(response.body.data.activeStudents, 1)
  assert.equal(response.body.data.inactiveStudents, 1)
  assert.equal(response.body.data.pendingStudents, 1)
  assert.equal(response.body.data.newRegistrations, 3)
  assert.deepEqual(response.body.data.statusTotals.map(({ status, count }) => [status, count]), [
    ['Active', 1], ['Inactive', 1], ['Pending', 1],
  ])
  assert.equal(response.body.data.departmentTotals.length, 2)
  assert.equal(response.body.data.departmentTotals[0].percentage + response.body.data.departmentTotals[1].percentage, 100)
  assert.equal(response.body.data.recentRegistrations.length, 3)
  assert.equal(response.body.data.recentRegistrations[0].id, 'EDU-00003')
  assert.equal(response.body.data.dateRange.range, '30d')
  assert.ok(response.body.data.enrollmentTrends.length > 0)
})

test('dashboard custom date ranges filter registration analytics and safely group missing departments', async () => {
  const { agent } = await createAdmin()
  await agent.post('/api/students').send(studentPayload())
  await agent.post('/api/students').send(studentPayload({
    name: 'Demi Wilkinson', email: 'demi@northstar.edu', status: 'Inactive', department: 'Engineering',
  }))
  await agent.post('/api/students').send(studentPayload({
    name: 'Drew Cano', email: 'drew@northstar.edu', status: 'Pending', department: 'Sciences',
  }))

  await Student.collection.updateOne(
    { studentId: 'EDU-00001' },
    { $set: { createdAt: new Date('2025-01-10T12:00:00.000Z') }, $unset: { department: '' } },
  )
  await Student.collection.updateOne(
    { studentId: 'EDU-00002' },
    { $set: { createdAt: new Date('2025-02-20T12:00:00.000Z') } },
  )
  await Student.collection.updateOne(
    { studentId: 'EDU-00003' },
    { $set: { createdAt: new Date('2024-12-31T12:00:00.000Z') } },
  )

  const response = await agent.get('/api/dashboard/stats?range=custom&startDate=2025-01-01&endDate=2025-12-31')
  assert.equal(response.status, 200, JSON.stringify(response.body))
  assert.equal(response.body.data.totalStudents, 3)
  assert.equal(response.body.data.newRegistrations, 2)
  assert.deepEqual(response.body.data.departmentTotals.map(({ department, count, percentage }) => [department, count, percentage]), [
    ['Engineering', 1, 50],
    ['Unspecified', 1, 50],
  ])
  assert.deepEqual(response.body.data.recentRegistrations.map(({ id }) => id), ['EDU-00002', 'EDU-00001'])
  assert.equal(response.body.data.enrollmentTrends.length, 12)
  assert.equal(response.body.data.enrollmentTrends[0].count, 1)
  assert.equal(response.body.data.enrollmentTrends[1].count, 1)
  assert.equal(response.body.data.enrollmentTrends[2].count, 0)
  assert.equal(response.body.data.dateRange.granularity, 'month')
})

test('dashboard date range query rejects invalid and inconsistent dates', async () => {
  const { agent } = await createAdmin()
  const invalidQueries = [
    '?range=custom',
    '?range=custom&startDate=2025-02-02&endDate=2025-02-01',
    '?range=custom&startDate=2025-02-30&endDate=2025-03-01',
    '?range=7d&startDate=2025-01-01',
  ]

  for (const query of invalidQueries) {
    const response = await agent.get(`/api/dashboard/stats${query}`)
    assert.equal(response.status, 400, query)
    assert.equal(response.body.success, false)
  }
})

test('dashboard returns complete empty analytics when the institution has no students', async () => {
  const { agent } = await createAdmin()
  const response = await agent.get('/api/dashboard/stats?range=7d')
  assert.equal(response.status, 200)
  assert.equal(response.body.data.totalStudents, 0)
  assert.equal(response.body.data.newRegistrations, 0)
  assert.deepEqual(response.body.data.departmentTotals, [])
  assert.deepEqual(response.body.data.enrollmentTrends, [])
  assert.deepEqual(response.body.data.recentRegistrations, [])
  assert.deepEqual(response.body.data.statusTotals.map(({ count }) => count), [0, 0, 0])
})

test('dashboard analytics never includes another institution’s student records', async () => {
  const firstInstitution = await createAdmin()
  const secondInstitution = await createAdmin({
    name: 'Taylor Quinn',
    email: 'taylor@eastvale.edu',
    institution: 'Eastvale Institute',
  })
  await firstInstitution.agent.post('/api/students').send(studentPayload())
  await secondInstitution.agent.post('/api/students').send(studentPayload({
    name: 'Morgan Lee',
    email: 'morgan@eastvale.edu',
    department: 'Sciences',
  }))

  const response = await firstInstitution.agent.get('/api/dashboard/stats')
  assert.equal(response.status, 200)
  assert.equal(response.body.data.totalStudents, 1)
  assert.equal(response.body.data.newRegistrations, 1)
  assert.deepEqual(response.body.data.departmentTotals.map(({ department }) => department), ['Engineering'])
  assert.deepEqual(response.body.data.recentRegistrations.map(({ name }) => name), ['Olivia Rhye'])
})

test('admin invitation creates a pending, least-privilege user without claiming to send email', async () => {
  const { agent } = await createAdmin()
  const response = await agent.post('/api/users/invite').send({
    name: 'Jamie Chen',
    email: 'jamie@northstar.edu',
    role: 'Registrar',
  })
  assert.equal(response.status, 201, JSON.stringify(response.body))
  assert.match(response.body.message, /no email was sent/i)
  assert.match(response.body.data.invitationUrl, /accept-invitation\?token=/)
  assert.equal(response.body.data.user.role, 'Registrar')
  assert.equal(response.body.data.user.systemRole, 'User')
  const stored = await User.findOne({ email: 'jamie@northstar.edu' })
  assert.equal(stored.isActive, false)
  assert.equal(stored.role, 'User')
  assert.equal(JSON.stringify(response.body).includes('invitationTokenHash'), false)
})

test('invitation acceptance activates the account and grants no admin privileges', async () => {
  const { agent } = await createAdmin()
  const invite = await agent.post('/api/users/invite').send({
    name: 'Jamie Chen', email: 'jamie@northstar.edu', role: 'Faculty',
  })
  const token = new URL(invite.body.data.invitationUrl).searchParams.get('token')
  const acceptedAgent = request.agent(app)
  const accepted = await acceptedAgent.post('/api/auth/accept-invitation').send({
    token,
    password: 'accepted-password-123',
  })
  assert.equal(accepted.status, 200)
  assert.equal(accepted.body.data.user.systemRole, 'User')
  assert.equal((await acceptedAgent.get('/api/auth/me')).status, 200)
  assert.equal((await acceptedAgent.get('/api/users')).status, 403)
})

test('user management is admin-only and cannot change a user system role', async () => {
  const { agent } = await createAdmin()
  const invite = await agent.post('/api/users/invite').send({
    name: 'Taylor Brooks', email: 'taylor@northstar.edu', role: 'Faculty',
  })
  const targetId = invite.body.data.user.id
  const users = await agent.get('/api/users')
  assert.equal(users.status, 200)
  assert.equal(users.body.meta.total, 2)

  const roleChange = await agent.put(`/api/users/${targetId}`).send({ role: 'Admin' })
  assert.equal(roleChange.status, 400)
  const updated = await agent.put(`/api/users/${targetId}`).send({ jobTitle: 'Registrar' })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.data.role, 'Registrar')
  assert.equal(updated.body.data.systemRole, 'User')

  const userAgent = request.agent(app)
  const token = new URL(invite.body.data.invitationUrl).searchParams.get('token')
  await userAgent.post('/api/auth/accept-invitation').send({ token, password: 'member-password-123' })
  assert.equal((await userAgent.get('/api/users')).status, 403)
  assert.equal((await userAgent.get('/api/students')).status, 200)
})

test('user management cannot expose or modify accounts from another institution', async () => {
  const firstInstitution = await createAdmin()
  const secondInstitution = await createAdmin({
    email: 'admin@another.edu',
    institution: 'Another College',
  })

  const listed = await firstInstitution.agent.get('/api/users')
  assert.equal(listed.status, 200)
  assert.equal(listed.body.meta.total, 1)
  assert.equal(listed.body.data[0].id, firstInstitution.user.id)

  const retrieved = await firstInstitution.agent.get(`/api/users/${secondInstitution.user.id}`)
  assert.equal(retrieved.status, 404)
  const updated = await firstInstitution.agent.put(`/api/users/${secondInstitution.user.id}`).send({
    name: 'Unauthorized Update',
  })
  assert.equal(updated.status, 404)
})

test('deactivating a user revokes existing sessions even after reactivation', async () => {
  const { agent: admin } = await createAdmin()
  const invite = await admin.post('/api/users/invite').send({
    name: 'Session Test Member', email: 'session-member@northstar.edu', role: 'Faculty',
  })
  const token = new URL(invite.body.data.invitationUrl).searchParams.get('token')
  const member = request.agent(app)
  const accepted = await member.post('/api/auth/accept-invitation').send({
    token,
    password: 'session-member-password',
  })
  assert.equal(accepted.status, 200)

  const memberId = accepted.body.data.user.id
  const deactivate = await admin.put(`/api/users/${memberId}`).send({ isActive: false })
  assert.equal(deactivate.status, 200)
  const reactivate = await admin.put(`/api/users/${memberId}`).send({ isActive: true })
  assert.equal(reactivate.status, 200)

  assert.equal((await member.get('/api/auth/me')).status, 401)
  const storedUser = await User.findById(memberId).select('+tokenVersion')
  assert.equal(storedUser.isActive, true)
  assert.equal(storedUser.tokenVersion, 1)

  const freshSession = request.agent(app)
  assert.equal((await freshSession.post('/api/auth/login').send({
    email: 'session-member@northstar.edu',
    password: 'session-member-password',
  })).status, 200)
  assert.equal((await freshSession.get('/api/auth/me')).status, 200)
})

test('users can update their profile and admin removal protects the current account', async () => {
  const { agent, user } = await createAdmin()
  const profile = await agent.put('/api/users/me').send({
    name: 'Alex Morgan Updated',
    institution: 'Northstar College',
    phone: '+1 415 555 0111',
  })
  assert.equal(profile.status, 200)
  assert.equal(profile.body.data.user.name, 'Alex Morgan Updated')
  assert.equal(profile.body.data.user.institution, 'Northstar College')
  assert.equal((await agent.delete(`/api/users/${user.id}`)).status, 400)
})

test('unknown routes, malformed JSON, and invalid user IDs use consistent error responses', async () => {
  const { agent } = await createAdmin()
  const missing = await request(app).get('/api/does-not-exist')
  assert.equal(missing.status, 404)
  assert.equal(missing.body.success, false)
  const invalidUser = await agent.get('/api/users/invalid')
  assert.equal(invalidUser.status, 400)
  const malformed = await request(app)
    .post('/api/auth/login')
    .set('content-type', 'application/json')
    .send('{"broken":')
  assert.equal(malformed.status, 400)
  assert.equal(malformed.body.success, false)
})

test('production-facing response serialization never includes password or invitation credentials', async () => {
  const { agent } = await createAdmin()
  const invite = await agent.post('/api/users/invite').send({
    name: 'Sam Rivera', email: 'sam@northstar.edu', role: 'Faculty',
  })
  const responseText = JSON.stringify(invite.body)
  assert.equal(responseText.includes('password'), false)
  assert.equal(responseText.includes('invitationTokenHash'), false)
})
