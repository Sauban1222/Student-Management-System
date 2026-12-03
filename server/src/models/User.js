import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['Admin', 'User'], required: true, default: 'User', index: true },
  jobTitle: { type: String, enum: ['Registrar', 'Faculty', ''], default: '' },
  institutionName: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  institutionId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  phone: { type: String, trim: true, maxlength: 40, default: '' },
  avatar: { type: String, trim: true, maxlength: 2048, default: '' },
  isActive: { type: Boolean, default: true, index: true },
  tokenVersion: { type: Number, default: 0, select: false },
  invitationTokenHash: { type: String, select: false },
  invitationExpiresAt: { type: Date, select: false },
}, {
  timestamps: true,
  toJSON: {
    transform(_doc, ret) {
      delete ret.password
      delete ret.tokenVersion
      delete ret.invitationTokenHash
      delete ret.invitationExpiresAt
      delete ret.__v
      return ret
    },
  },
})

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12)
  }
})

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password)
}

const User = mongoose.models.User || mongoose.model('User', userSchema)
export default User