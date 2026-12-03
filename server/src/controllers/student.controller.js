import * as studentService from '../services/student.service.js'
import { sendSuccess } from '../utils/responses.js'

export async function list(req, res) {
  const result = await studentService.listStudents(req.user.institutionId, req.validated.query)
  return sendSuccess(res, { data: result.data, meta: result.meta })
}

export async function get(req, res) {
  const student = await studentService.getStudent(req.user.institutionId, req.validated.params.id)
  return sendSuccess(res, { data: student })
}

export async function create(req, res) {
  const student = await studentService.createStudent(req.user.institutionId, req.validated.body)
  return sendSuccess(res, { statusCode: 201, message: 'Student created successfully.', data: student })
}

export async function update(req, res) {
  const student = await studentService.updateStudent(
    req.user.institutionId,
    req.validated.params.id,
    req.validated.body,
  )
  return sendSuccess(res, { message: 'Student updated successfully.', data: student })
}

export async function remove(req, res) {
  const student = await studentService.deleteStudent(req.user.institutionId, req.validated.params.id)
  return sendSuccess(res, { message: 'Student deleted successfully.', data: student })
}