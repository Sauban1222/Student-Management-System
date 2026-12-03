import mongoose from 'mongoose'
import { ZodError } from 'zod'
import HttpError from '../utils/HttpError.js'

export function notFoundHandler(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`))
}

export function errorHandler(error, _req, res, _next) {
  let statusCode = 500
  let message = 'Internal server error.'
  let errors

  if (error instanceof HttpError) {
    statusCode = error.statusCode
    message = error.message
    errors = error.errors
  } else if (error instanceof ZodError) {
    statusCode = 400
    message = 'Validation failed.'
    errors = error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
  } else if (error?.code === 11000) {
    statusCode = 409
    message = 'A record with that value already exists.'
    errors = Object.keys(error.keyPattern || {}).map((field) => ({ field, message: `${field} must be unique.` }))
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400
    message = 'Validation failed.'
    errors = Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }))
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400
    message = 'The supplied identifier is invalid.'
    errors = [{ field: error.path, message: 'Invalid identifier.' }]
  } else if (error?.type === 'entity.parse.failed') {
    statusCode = 400
    message = 'Request body contains invalid JSON.'
  } else if (error?.name === 'TokenExpiredError' || error?.name === 'JsonWebTokenError') {
    statusCode = 401
    message = 'Session is invalid or expired. Please sign in again.'
  }

  if (statusCode >= 500) {
    console.error(error)
  }

  const response = { success: false, message }
  if (errors?.length) response.errors = errors
  if (process.env.NODE_ENV !== 'production' && statusCode >= 500) response.debug = error.message
  return res.status(statusCode).json(response)
}
