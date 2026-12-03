import mongoose from 'mongoose'

const studentSchema = new mongoose.Schema({
  studentId: { type: String, required: true, trim: true },
  institutionId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 40, default: '' },
  gender: { type: String, trim: true, maxlength: 40, default: '' },
  department: { type: String, required: true, trim: true, maxlength: 100 },
  course: { type: String, required: true, trim: true, maxlength: 120 },
  enrollmentDate: { type: Date, required: true },
  status: { type: String, enum: ['Active', 'Inactive', 'Pending'], required: true, default: 'Active' },
  year: { type: String, trim: true, maxlength: 40, default: '' },
  location: { type: String, trim: true, maxlength: 160, default: '' },
  address: { type: String, trim: true, maxlength: 300, default: '' },
}, {
  timestamps: true,
  toJSON: {
    transform(_doc, ret) {
      delete ret.__v
      return ret
    },
  },
})

studentSchema.index({ institutionId: 1, studentId: 1 }, { unique: true })
studentSchema.index({ institutionId: 1, email: 1 }, { unique: true })
studentSchema.index({ institutionId: 1, fullName: 1 })
studentSchema.index({ institutionId: 1, enrollmentDate: -1 })
studentSchema.index({ institutionId: 1, createdAt: -1, _id: -1 })
studentSchema.index({ institutionId: 1, department: 1, status: 1 })
studentSchema.index({ institutionId: 1, course: 1 })
studentSchema.index({ institutionId: 1, year: 1 })
studentSchema.index({ institutionId: 1, status: 1 })

const Student = mongoose.models.Student || mongoose.model('Student', studentSchema)
export default Student