import HttpError from '../utils/HttpError.js'

export function validate({ body, params, query } = {}) {
  return (req, res, next) => {
    const errors = []

    for (const [source, schema] of Object.entries({ body, params, query })) {
      if (!schema) continue
      const result = schema.safeParse(req[source])
      if (result.success) {
        req.validated ??= {}
        req.validated[source] = result.data
      } else {
        errors.push(...result.error.issues.map((issue) => ({
          field: [source, ...issue.path].join('.'),
          message: issue.message,
        })))
      }
    }

    if (errors.length) return next(new HttpError(400, 'Validation failed.', errors))
    next()
  }
}
