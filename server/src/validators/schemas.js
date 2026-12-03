import { z } from 'zod'

const emailSchema = z.email().max(254).transform((email) => email.toLowerCase())
const passwordSchema = z.string()
  .min(8)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes.')
const optionalText = (max) => z.string().trim().max(max).optional()
const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid YYYY-MM-DD date.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  }, 'Use a valid calendar date.')

const registerSchema = z.strictObject({
  fullName: z.string().trim().min(2).max(100).optional(),
  name: z.string().trim().min(2).max(100).optional(),
  email: emailSchema,
  password: passwordSchema,
  institutionName: z.string().trim().min(2).max(120).optional(),
  institution: z.string().trim().min(2).max(120).optional(),
  phone: optionalText(40),
}).transform(({ name, institution, ...data }) => ({
  ...data,
  fullName: data.fullName ?? name,
  institutionName: data.institutionName ?? institution ?? 'My Institution',
})).refine((data) => Boolean(data.fullName), {
  path: ['fullName'],
  message: 'Full name is required.',
})

const studentFields = {
  fullName: z.string().trim().min(2).max(100).optional(),
  name: z.string().trim().min(2).max(100).optional(),
  email: emailSchema.optional(),
  department: z.string().trim().min(2).max(100).optional(),
  course: z.string().trim().min(2).max(120).optional(),
  enrollmentDate: dateSchema.optional(),
  status: z.enum(['Active', 'Inactive', 'Pending']).optional(),
  year: z.string().trim().max(40).optional(),
  phone: optionalText(40),
  location: optionalText(160),
  gender: optionalText(40),
  address: optionalText(300),
}

const studentCreateSchema = z.strictObject({
  ...studentFields,
  name: studentFields.name.unwrap().optional(),
  fullName: studentFields.fullName.unwrap().optional(),
  email: emailSchema,
  department: z.string().trim().min(2).max(100),
  course: z.string().trim().min(2).max(120),
  enrollmentDate: dateSchema,
  status: z.enum(['Active', 'Inactive', 'Pending']).default('Active'),
  year: z.string().trim().max(40).default(''),
  phone: optionalText(40),
  location: optionalText(160),
  gender: optionalText(40),
  address: optionalText(300),
}).transform(({ name, ...data }) => ({ ...data, fullName: data.fullName ?? name }))
  .refine((data) => Boolean(data.fullName), { path: ['fullName'], message: 'Full name is required.' })

const studentUpdateSchema = z.strictObject(studentFields)
  .transform(({ name, ...data }) => ({ ...data, fullName: data.fullName ?? name }))
  .refine((data) => Object.values(data).some((value) => value !== undefined), 'At least one student field is required.')

const objectIdOrStudentId = z.string().refine(
  (id) => /^[a-f\d]{24}$/i.test(id) || /^EDU-\d{5,}$/.test(id),
  'Student ID is invalid.',
)

const paginationFields = {
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
}

export const schemas = {
  register: registerSchema,
  login: z.strictObject({
    email: emailSchema,
    password: z.string().min(1).max(128),
  }),
  acceptInvitation: z.strictObject({
    token: z.string().min(32).max(256),
    password: passwordSchema,
  }),
  studentCreate: studentCreateSchema,
  studentUpdate: studentUpdateSchema,
  studentIdParams: z.strictObject({ id: objectIdOrStudentId }),
  studentQuery: z.strictObject({
    ...paginationFields,
    department: z.string().trim().min(1).max(100).optional(),
    course: z.string().trim().min(1).max(120).optional(),
    year: z.string().trim().min(1).max(40).optional(),
    status: z.enum(['Active', 'Inactive', 'Pending']).optional(),
    enrollmentFrom: dateSchema.optional(),
    enrollmentTo: dateSchema.optional(),
    sortBy: z.enum(['name', 'studentId', 'department', 'enrollmentDate', 'status']).default('enrollmentDate'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }).refine(
    ({ enrollmentFrom, enrollmentTo }) => !enrollmentFrom || !enrollmentTo || enrollmentFrom <= enrollmentTo,
    { path: ['enrollmentFrom'], message: 'Enrollment start date must be on or before the end date.' },
  ),
  dashboardQuery: z.strictObject({
    range: z.enum(['7d', '30d', '90d', 'year', 'custom']).default('30d'),
    startDate: dateSchema.optional(),
    endDate: dateSchema.optional(),
  }).refine(
    ({ range, startDate, endDate }) => range !== 'custom' || Boolean(startDate && endDate),
    { path: ['startDate'], message: 'Custom ranges require both startDate and endDate.' },
  ).refine(
    ({ range, startDate, endDate }) => range === 'custom' || (!startDate && !endDate),
    { path: ['range'], message: 'startDate and endDate are only allowed with range=custom.' },
  ).refine(
    ({ range, startDate, endDate }) => range !== 'custom' || !startDate || !endDate || startDate <= endDate,
    { path: ['startDate'], message: 'startDate must be on or before endDate.' },
  ),
  userIdParams: z.strictObject({
    id: z.string().regex(/^[a-f\d]{24}$/i, 'User ID is invalid.'),
  }),
  userQuery: z.strictObject({
    ...paginationFields,
    role: z.enum(['Admin', 'User', 'Registrar', 'Faculty']).optional(),
    isActive: z.enum(['true', 'false']).optional(),
  }),
  userUpdate: z.strictObject({
    fullName: z.string().trim().min(2).max(100).optional(),
    name: z.string().trim().min(2).max(100).optional(),
    email: emailSchema.optional(),
    phone: optionalText(40),
    avatar: z.url().max(2048).or(z.literal('')).optional(),
    isActive: z.boolean().optional(),
    jobTitle: z.enum(['Registrar', 'Faculty', '']).optional(),
  }).transform(({ name, ...data }) => ({ ...data, fullName: data.fullName ?? name }))
    .refine((data) => Object.values(data).some((value) => value !== undefined), 'At least one user field is required.'),
  profileUpdate: z.strictObject({
    fullName: z.string().trim().min(2).max(100).optional(),
    name: z.string().trim().min(2).max(100).optional(),
    email: emailSchema.optional(),
    institutionName: z.string().trim().min(2).max(120).optional(),
    institution: z.string().trim().min(2).max(120).optional(),
    phone: optionalText(40),
  }).transform(({ name, institution, ...data }) => ({
    ...data,
    fullName: data.fullName ?? name,
    institutionName: data.institutionName ?? institution,
  })).refine((data) => Object.values(data).some((value) => value !== undefined), 'At least one profile field is required.'),
  invite: z.strictObject({
    fullName: z.string().trim().min(2).max(100).optional(),
    name: z.string().trim().min(2).max(100).optional(),
    email: emailSchema,
    role: z.enum(['Registrar', 'Faculty']).default('Faculty'),
  }).transform(({ name, ...data }) => ({ ...data, fullName: data.fullName ?? name }))
    .refine((data) => Boolean(data.fullName), { path: ['fullName'], message: 'Full name is required.' }),
}
