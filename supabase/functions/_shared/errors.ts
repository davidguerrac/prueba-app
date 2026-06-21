// Shared error types for AthleteOS Edge Functions

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }

  toEnvelope() {
    return {
      error: {
        code: this.code,
        message: this.message,
        request_id: crypto.randomUUID(),
        ...(this.details !== undefined ? { details: this.details } : {}),
      },
    }
  }

  static unauthorized(message = 'Unauthorized') {
    return new ApiError('UNAUTHORIZED', message, 401)
  }

  static forbidden(message = 'Forbidden') {
    return new ApiError('FORBIDDEN', message, 403)
  }

  static notFound(resource: string) {
    return new ApiError('NOT_FOUND', `${resource} not found`, 404)
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError('BAD_REQUEST', message, 400, details)
  }

  static conflict(message: string) {
    return new ApiError('CONFLICT', message, 409)
  }

  static tooManyRequests(message = 'Rate limit exceeded') {
    return new ApiError('TOO_MANY_REQUESTS', message, 429)
  }

  static internal(requestId: string) {
    return new ApiError('INTERNAL_ERROR', 'An internal error occurred', 500, { request_id: requestId })
  }
}
