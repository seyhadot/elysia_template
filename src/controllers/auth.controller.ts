import authService from '../services/auth.service'
import ResponseHelper from '../utils/response'
import logger from '../utils/logger'
import {
  RegisterSchema,
  LoginSchema,
  UpdateUserSchema,
  ChangePasswordSchema} from '../models/user.model'

/**
 * Authentication controller handling all auth-related endpoints
 */
export class AuthController {
  
  /**
   * Register a new user
   */
  async register({ body }: { body: any }): Promise<any> {
    try {
      // Validate request body with Zod
      const validatedData = RegisterSchema.parse(body)
      
      // Register user
      const result = await authService.register(validatedData)
      
      logger.info('User registration successful', { userId: result.user._id, email: result.user.email })
      
             return ResponseHelper.success({
         message: 'User registered successfully',
         user: result.user,
         token: result.token
       })
      
    } catch (error) {
      if (error instanceof Error) {
        // Handle Zod validation errors
        if (error.name === 'ZodError') {
          return ResponseHelper.error('VALIDATION_ERROR', 'Invalid input data', error.message)
        }
        
        // Handle duplicate user errors
        if (error.message.includes('already exists')) {
          return ResponseHelper.error('CONFLICT', error.message)
        }
        
        logger.error('Registration failed', { error: error.message })
        return ResponseHelper.error('REGISTRATION_FAILED', error.message)
      }
      
      logger.error('Registration failed with unknown error', { error })
      return ResponseHelper.error('INTERNAL_ERROR', 'Registration failed')
    }
  }

  /**
   * Login user
   */
  async login({ body }: { body: any }): Promise<any> {
    try {
      // Validate request body with Zod
      const validatedData = LoginSchema.parse(body)
      
      // Login user
      const result = await authService.login(validatedData)
      
      logger.info('User login successful', { userId: result.user._id, email: result.user.email })
      
      return ResponseHelper.success({
        message: 'Login successful',
        user: result.user,
        token: result.token
      })
      
    } catch (error) {
      if (error instanceof Error) {
        // Handle Zod validation errors
        if (error.name === 'ZodError') {
          return ResponseHelper.error('VALIDATION_ERROR', 'Invalid input data', error.message)
        }
        
        // Handle authentication errors
        if (error.message.includes('Invalid email or password') || 
            error.message.includes('Account is deactivated')) {
          return ResponseHelper.error('UNAUTHORIZED', error.message)
        }
        
        logger.error('Login failed', { error: error.message })
        return ResponseHelper.error('LOGIN_FAILED', error.message)
      }
      
      logger.error('Login failed with unknown error', { error })
      return ResponseHelper.error('INTERNAL_ERROR', 'Login failed')
    }
  }

  /**
   * Get current user profile
   */
  async getProfile(context: any): Promise<any> {
    try {
      const userId = context.user?.userId
      
      if (!userId) {
        return ResponseHelper.error('UNAUTHORIZED', 'User not authenticated')
      }
      
      const user = await authService.getUserById(userId)
      
      if (!user) {
        return ResponseHelper.error('NOT_FOUND', 'User not found')
      }
      
      return ResponseHelper.success({
        message: 'Profile retrieved successfully',
        user
      })
      
    } catch (error) {
      logger.error('Failed to get user profile', { error: error instanceof Error ? error.message : error })
      return ResponseHelper.error('INTERNAL_ERROR', 'Failed to retrieve profile')
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(context: any): Promise<any> {
    try {
      const userId = context.user?.userId
      const body = context.body
      
      if (!userId) {
        return ResponseHelper.error('UNAUTHORIZED', 'User not authenticated')
      }
      
      // Validate request body with Zod
      const validatedData = UpdateUserSchema.parse(body)
      
      // Update user profile
      const updatedUser = await authService.updateProfile(userId, validatedData)
      
      logger.info('User profile updated', { userId, updatedFields: Object.keys(validatedData) })
      
      return ResponseHelper.success({
        message: 'Profile updated successfully',
        user: updatedUser
      })
      
    } catch (error) {
      if (error instanceof Error) {
        // Handle Zod validation errors
        if (error.name === 'ZodError') {
          return ResponseHelper.error('VALIDATION_ERROR', 'Invalid input data', error.message)
        }
        
        // Handle username conflict
        if (error.message.includes('Username is already taken')) {
          return ResponseHelper.error('CONFLICT', error.message)
        }
        
        // Handle user not found
        if (error.message.includes('User not found')) {
          return ResponseHelper.error('NOT_FOUND', error.message)
        }
        
        logger.error('Profile update failed', { userId: context.user?.userId, error: error.message })
        return ResponseHelper.error('UPDATE_FAILED', error.message)
      }
      
      logger.error('Profile update failed with unknown error', { error })
      return ResponseHelper.error('INTERNAL_ERROR', 'Profile update failed')
    }
  }

  /**
   * Change user password
   */
  async changePassword(context: any): Promise<any> {
    try {
      const userId = context.user?.userId
      const body = context.body
      
      if (!userId) {
        return ResponseHelper.error('UNAUTHORIZED', 'User not authenticated')
      }
      
      // Validate request body with Zod
      const validatedData = ChangePasswordSchema.parse(body)
      
      // Change password
      await authService.changePassword(userId, validatedData)
      
      logger.info('Password changed successfully', { userId })
      
      return ResponseHelper.success({
        message: 'Password changed successfully'
      })
      
    } catch (error) {
      if (error instanceof Error) {
        // Handle Zod validation errors
        if (error.name === 'ZodError') {
          return ResponseHelper.error('VALIDATION_ERROR', 'Invalid input data', error.message)
        }
        
        // Handle incorrect password
        if (error.message.includes('Current password is incorrect')) {
          return ResponseHelper.error('UNAUTHORIZED', error.message)
        }
        
        // Handle user not found
        if (error.message.includes('User not found')) {
          return ResponseHelper.error('NOT_FOUND', error.message)
        }
        
        logger.error('Password change failed', { userId: context.user?.userId, error: error.message })
        return ResponseHelper.error('PASSWORD_CHANGE_FAILED', error.message)
      }
      
      logger.error('Password change failed with unknown error', { error })
      return ResponseHelper.error('INTERNAL_ERROR', 'Password change failed')
    }
  }

  /**
   * Logout user (client-side token invalidation)
   */
  async logout(context: any): Promise<any> {
    try {
      const userId = context.user?.userId
      
      if (userId) {
        logger.info('User logged out', { userId })
      }
      
      return ResponseHelper.success({
        message: 'Logged out successfully'
      })
      
    } catch (error) {
      logger.error('Logout failed', { error: error instanceof Error ? error.message : error })
      return ResponseHelper.error('INTERNAL_ERROR', 'Logout failed')
    }
  }

  /**
   * Deactivate user account
   */
  async deactivateAccount(context: any): Promise<any> {
    try {
      const userId = context.user?.userId
      
      if (!userId) {
        return ResponseHelper.error('UNAUTHORIZED', 'User not authenticated')
      }
      
      await authService.deactivateUser(userId)
      
      logger.info('User account deactivated', { userId })
      
      return ResponseHelper.success({
        message: 'Account deactivated successfully'
      })
      
    } catch (error) {
      logger.error('Account deactivation failed', { userId: context.user?.userId, error: error instanceof Error ? error.message : error })
      return ResponseHelper.error('INTERNAL_ERROR', 'Account deactivation failed')
    }
  }
}

export const authController = new AuthController()
export default authController
