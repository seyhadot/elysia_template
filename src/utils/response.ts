interface ApiResponse<T> {
  success: true
  data: T
  message?: string
  timestamp: string
}

interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
    details?: any
  }
  timestamp: string
}

export class ResponseHelper {
  /**
   * Create a successful response
   */
  static success<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      data,
      message,
      timestamp: new Date().toISOString()
    }
  }

  /**
   * Create an error response
   */
  static error(code: string, message?: string, details?: any): ErrorResponse {
    return {
      success: false,
      error: {
        code,
        message: message || 'An error occurred',
        details
      },
      timestamp: new Date().toISOString()
    }
  }

  /**
   * Create a validation error response
   */
  static validationError(message: string = 'Validation failed'): ErrorResponse {
    return this.error('VALIDATION_ERROR', message, 400)
  }

  /**
   * Create a not found error response
   */
  static notFound(resource: string = 'Resource'): ErrorResponse {
    return this.error('NOT_FOUND', `${resource} not found`, 404)
  }

  /**
   * Create an unauthorized error response
   */
  static unauthorized(message: string = 'Unauthorized'): ErrorResponse {
    return this.error('UNAUTHORIZED', message, 401)
  }

  /**
   * Create a forbidden error response
   */
  static forbidden(message: string = 'Forbidden'): ErrorResponse {
    return this.error('FORBIDDEN', message, 403)
  }

  /**
   * Create an internal server error response
   */
  static internalError(message: string = 'Internal server error'): ErrorResponse {
    return this.error('INTERNAL_ERROR', message, 500)
  }

  /**
   * Create a conflict error response
   */
  static conflict(message: string = 'Resource conflict'): ErrorResponse {
    return this.error('CONFLICT', message, 409)
  }
}

export default ResponseHelper
