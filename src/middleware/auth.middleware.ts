import authService from '../services/auth.service'
import ResponseHelper from '../utils/response'
import logger from '../utils/logger'

/**
 * Authentication middleware for protecting routes
 */
export const authMiddleware = async (context: any): Promise<any> => {
  try {
    const authHeader = context.headers.authorization
    
    if (!authHeader) {
      return ResponseHelper.error('UNAUTHORIZED', 'Authorization header is required')
    }
    
    if (!authHeader.startsWith('Bearer ')) {
      return ResponseHelper.error('UNAUTHORIZED', 'Invalid authorization header format. Use: Bearer <token>')
    }
    
    const token = authHeader.substring(7) // Remove 'Bearer ' prefix
    
    if (!token) {
      return ResponseHelper.error('UNAUTHORIZED', 'Token is required')
    }
    
    // Verify token and get user payload
    const userPayload = authService.verifyToken(token)
    
    // Add user to context
    context.user = userPayload
    
    logger.debug('User authenticated successfully', { userId: userPayload.userId })
    
  } catch (error) {
    logger.warn('Authentication failed', { error: error instanceof Error ? error.message : error })
    return ResponseHelper.error('UNAUTHORIZED', 'Invalid or expired token')
  }
}

/**
 * Optional authentication middleware - doesn't fail if no token provided
 */
export const optionalAuthMiddleware = async (context: any): Promise<void> => {
  try {
    const authHeader = context.headers.authorization
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      
      if (token) {
        const userPayload = authService.verifyToken(token)
        context.user = userPayload
        logger.debug('User authenticated via optional middleware', { userId: userPayload.userId })
      }
    }
  } catch (error) {
    // Silently ignore authentication errors in optional middleware
    logger.debug('Optional authentication failed', { error: error instanceof Error ? error.message : error })
  }
}

/**
 * Role-based authorization middleware
 */
export const requireRole = (allowedRoles: string[]) => {
  return async (context: any): Promise<any> => {
    if (!context.user) {
      return ResponseHelper.error('UNAUTHORIZED', 'User not authenticated')
    }
    
    if (!allowedRoles.includes(context.user.role)) {
      logger.warn('Access denied - insufficient permissions', { 
        userId: context.user.userId, 
        userRole: context.user.role, 
        requiredRoles: allowedRoles 
      })
      return ResponseHelper.error('FORBIDDEN', 'Insufficient permissions')
    }
    
    logger.debug('Role authorization successful', { 
      userId: context.user.userId, 
      role: context.user.role 
    })
  }
}

/**
 * Admin-only middleware
 */
export const requireAdmin = requireRole(['admin'])

export default authMiddleware 