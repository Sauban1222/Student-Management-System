export function sendSuccess(res, { statusCode = 200, message = 'Request successful', data, meta } = {}) {
  const response = { success: true, message, data }
  if (meta) response.meta = meta
  return res.status(statusCode).json(response)
}

export function presentUser(user) {
  const role = user.role === 'Admin' ? 'Administrator' : user.jobTitle || 'User'
  return {
    id: user._id.toString(),
    name: user.fullName,
    fullName: user.fullName,
    email: user.email,
    role,
    systemRole: user.role,
    institution: user.institutionName,
    institutionName: user.institutionName,
    phone: user.phone || '',
    avatar: user.avatar || '',
    status: user.isActive ? 'Active' : 'Pending',
    lastActive: user.isActive ? 'Recently active' : 'Invitation pending',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export function presentStudent(student) {
  const record = typeof student.toObject === 'function' ? student.toObject() : student
  const name = record.fullName
  return {
    id: record.studentId,
    studentId: record.studentId,
    name,
    fullName: name,
    email: record.email,
    phone: record.phone || '',
    gender: record.gender || '',
    department: record.department,
    course: record.course,
    enrollmentDate: new Date(record.enrollmentDate).toISOString().slice(0, 10),
    status: record.status,
    year: record.year || '',
    location: record.location || '',
    address: record.address || '',
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}
