import mongoose from 'mongoose'
import { isDatabaseConnected } from '../config/database.js'
import Counter from '../models/Counter.js'
import Student from '../models/Student.js'
import { memoryStore } from '../store/memoryStore.js'
import HttpError from '../utils/HttpError.js'
import { presentStudent } from '../utils/responses.js'

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function toModelFields(data) {
  const { name, ...fields } = data
  const normalized = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined))
  if (name && !normalized.fullName) normalized.fullName = name
  if (normalized.enrollmentDate) normalized.enrollmentDate = new Date(`${normalized.enrollmentDate}T00:00:00.000Z`)
  return normalized
}

function studentLookup(id) {
  if (mongoose.isValidObjectId(id)) return { _id: id }
  return { studentId: id }
}

const studentSortFields = {
  name: 'fullName',
  studentId: 'studentId',
  department: 'department',
  enrollmentDate: 'enrollmentDate',
  status: 'status',
}
const studentResponseFields = 'studentId fullName email phone gender department course enrollmentDate status year location address createdAt updatedAt'

export async function listStudents(institutionId, query) {
  if (!isDatabaseConnected()) {
    return memoryStore.listStudents(institutionId, query)
  }

  const filter = { institutionId }
  if (query.department) filter.department = query.department
  if (query.course) filter.course = query.course
  if (query.year) filter.year = query.year
  if (query.status) filter.status = query.status
  if (query.enrollmentFrom || query.enrollmentTo) {
    filter.enrollmentDate = {}
    if (query.enrollmentFrom) {
      filter.enrollmentDate.$gte = new Date(`${query.enrollmentFrom}T00:00:00.000Z`)
    }
    if (query.enrollmentTo) {
      const endDate = new Date(`${query.enrollmentTo}T00:00:00.000Z`)
      endDate.setUTCDate(endDate.getUTCDate() + 1)
      filter.enrollmentDate.$lt = endDate
    }
  }
  if (query.search) {
    const search = new RegExp(escapeRegex(query.search), 'i')
    filter.$or = [
      { fullName: search },
      { studentId: search },
      { email: search },
      { department: search },
      { course: search },
    ]
  }

  const skip = (query.page - 1) * query.limit
  const sortDirection = query.sortOrder === 'asc' ? 1 : -1
  const sortField = studentSortFields[query.sortBy] || studentSortFields.enrollmentDate
  const sort = { [sortField]: sortDirection, _id: 1 }
  const [records, total] = await Promise.all([
    Student.find(filter).select(studentResponseFields).sort(sort).skip(skip).limit(query.limit).lean(),
    Student.countDocuments(filter),
  ])
  return {
    data: records.map(presentStudent),
    meta: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) },
  }
}

export async function getStudent(institutionId, id) {
  if (!isDatabaseConnected()) {
    return memoryStore.getStudent(institutionId, id)
  }

  const student = await Student.findOne({ ...studentLookup(id), institutionId }).select(studentResponseFields)
  if (!student) throw new HttpError(404, 'Student not found.')
  return presentStudent(student)
}

export async function createStudent(institutionId, data) {
  if (!isDatabaseConnected()) {
    return memoryStore.createStudent(institutionId, data)
  }

  const { sequence } = await Counter.findOneAndUpdate(
    { _id: institutionId.toString() },
    { $inc: { sequence: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  )
  const student = await Student.create({
    ...toModelFields(data),
    institutionId,
    studentId: `EDU-${String(sequence).padStart(5, '0')}`,
  })
  return presentStudent(student)
}

export async function updateStudent(institutionId, id, data) {
  if (!isDatabaseConnected()) {
    return memoryStore.updateStudent(institutionId, id, data)
  }

  const student = await Student.findOne({ ...studentLookup(id), institutionId })
  if (!student) throw new HttpError(404, 'Student not found.')
  Object.assign(student, toModelFields(data))
  await student.save()
  return presentStudent(student)
}

export async function deleteStudent(institutionId, id) {
  if (!isDatabaseConnected()) {
    return memoryStore.deleteStudent(institutionId, id)
  }

  const student = await Student.findOneAndDelete({ ...studentLookup(id), institutionId }).select(studentResponseFields)
  if (!student) throw new HttpError(404, 'Student not found.')
  return presentStudent(student)
}
