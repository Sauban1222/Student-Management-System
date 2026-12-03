import dotenv from 'dotenv'
import path from 'node:path'
import { z } from 'zod'

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(import.meta.dirname, '../../../.env'), override: true })
  dotenv.config({ path: path.resolve(import.meta.dirname, '../../.env'), override: true })
}

const emptyToUndefined = (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value)

const envSchema = z.object({
  NODE_ENV: z.preprocess(emptyToUndefined, z.enum(['development', 'test', 'production']).default('development')),
  PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).default(3000)),
  CLIENT_URL: z.preprocess(emptyToUndefined, z.string().url().default('http://localhost:3000')),
  MONGODB_URI: z.preprocess(emptyToUndefined, z.string().default('')),
  JWT_SECRET: z.preprocess(
    emptyToUndefined,
    z.string().min(32, 'JWT_SECRET must be at least 32 characters.').default('edumanage-local-dev-jwt-secret-key-change-in-prod'),
  ),
  JWT_EXPIRES_IN: z.preprocess(emptyToUndefined, z.string().min(1).default('1d')),
})

const parsedEnv = envSchema.safeParse(process.env)

if (!parsedEnv.success) {
  const details = parsedEnv.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')
  throw new Error(`Invalid server environment configuration: ${details}`)
}

if (!process.env.JWT_SECRET) {
  console.warn('[EduManage] JWT_SECRET is not set; using default development secret.')
}

export const env = {
  nodeEnv: parsedEnv.data.NODE_ENV,
  port: parsedEnv.data.PORT,
  clientUrl: parsedEnv.data.CLIENT_URL,
  mongoUri: parsedEnv.data.MONGODB_URI,
  jwtSecret: parsedEnv.data.JWT_SECRET,
  jwtExpiresIn: parsedEnv.data.JWT_EXPIRES_IN,
  isProduction: parsedEnv.data.NODE_ENV === 'production',
}
