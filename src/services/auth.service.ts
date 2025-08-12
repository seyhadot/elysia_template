import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import database from '../utils/database'
import logger from '../utils/logger'
import {
  RegisterRequest,
  LoginRequest,
  UpdateUserRequest,
  ChangePasswordRequest,
  UserResponse,
  JWTPayload,
  UserResponseSchema,
  JWTPayloadSchema
} from '../models/user.model'
import { generateId } from '../utils/id'

/**
 * Authentication service handling user registration, login, password management
 */
export class AuthService {
  private readonly SALT_ROUNDS = 12
  private readonly COLLECTION_NAME = 'users'

  /**
   * Register a new user
   */
  async register(userData: RegisterRequest): Promise<{ user: UserResponse; token: string }> {
    try {
      const collection = database.getCollection(this.COLLECTION_NAME)
      
      // Check if user already exists
      const existingUser = await collection.findOne({
        $or: [
          { email: userData.email },
          { username: userData.username }
        ]
      })
      
      if (existingUser) {
        const field = existingUser.email === userData.email ? 'email' : 'username'
        throw new Error(`User with this ${field} already exists`)
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, this.SALT_ROUNDS)
      
      // Create user object with generated hex ID
      const userId = generateId()
      const newUserData = {
        _id: userId,
        email: userData.email,
        username: userData.username,
        password: hashedPassword,
        firstName: userData.firstName,
        lastName: userData.lastName,
        isActive: true,
        role: 'user' as const,
        createdAt: new Date(),
        updatedAt: new Date()
      }
      
      // Insert user into database
      await (collection as any).insertOne(newUserData)
      
      // Generate JWT token
      const token = this.generateToken({
        userId: userId,
        email: newUserData.email,
        username: newUserData.username,
        role: newUserData.role
      })
      
      // Return user without password
      const userResponse = UserResponseSchema.parse({
        ...newUserData,
        _id: userId
      })
      
      logger.info('User registered successfully', { userId, email: newUserData.email })
      
      return { user: userResponse, token }
    } catch (error) {
      logger.error('Registration failed', { error: error instanceof Error ? error.message : error })
      throw error
    }
  }

  /**
   * Login user
   */
  async login(credentials: LoginRequest): Promise<{ user: UserResponse; token: string }> {
    try {
      const collection = database.getCollection(this.COLLECTION_NAME)
      
      // Check if identifier is email or username
      const isEmail = credentials.identifier.includes('@')
      const query = isEmail 
        ? { email: credentials.identifier }
        : { username: credentials.identifier }
      
      // Find user by email or username
      const user = await (collection as any).findOne(query)
      
      if (!user) {
        throw new Error('Invalid email/username or password')
      }
      
      // Check if user is active
      if (!user.isActive) {
        throw new Error('Account is deactivated. Please contact support.')
      }
      
      // Verify password
      const isPasswordValid = await bcrypt.compare(credentials.password, user.password)
      
      if (!isPasswordValid) {
        throw new Error('Invalid email/username or password')
      }
      
      // Update last login time
      await collection.updateOne(
        { _id: user._id },
        { 
          $set: { 
            lastLoginAt: new Date(),
            updatedAt: new Date()
          }
        }
      )
      
      // Generate JWT token
      const token = this.generateToken({
        userId: user._id as unknown as string,
        email: user.email,
        username: user.username,
        role: user.role
      })
      
      // Return user without password
      const userResponse = UserResponseSchema.parse(user)
      
      logger.info('User logged in successfully', { userId: user._id, email: user.email })
      
      return { user: userResponse, token }
    } catch (error) {
      logger.error('Login failed', { error: error instanceof Error ? error.message : error })
      throw error
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<UserResponse | null> {
    try {
      const collection = database.getCollection(this.COLLECTION_NAME)
      const user = await (collection as any).findOne({ _id: userId })
      
      if (!user) {
        return null
      }
      
      return UserResponseSchema.parse(user)
    } catch (error) {
      logger.error('Failed to get user by ID', { userId, error: error instanceof Error ? error.message : error })
      throw error
    }
  }

  /**
   * Update user profile
   */
  async updateProfile(userId: string, updateData: UpdateUserRequest): Promise<UserResponse> {
    try {
      const collection = database.getCollection(this.COLLECTION_NAME)
      
      // Check if username is being updated and if it's already taken
      if (updateData.username) {
        const existingUser = await (collection as any).findOne({ 
          username: updateData.username,
          _id: { $ne: userId }
        })
        
        if (existingUser) {
          throw new Error('Username is already taken')
        }
      }
      
      // Update user
      const result = await (collection as any).findOneAndUpdate(
        { _id: userId },
        { 
          $set: { 
            ...updateData,
            updatedAt: new Date()
          }
        },
        { returnDocument: 'after' }
      )
      
      if (!result) {
        throw new Error('User not found')
      }
      
      const userResponse = UserResponseSchema.parse(result)
      
      logger.info('User profile updated', { userId, updatedFields: Object.keys(updateData) })
      
      return userResponse
    } catch (error) {
      logger.error('Failed to update user profile', { userId, error: error instanceof Error ? error.message : error })
      throw error
    }
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, passwordData: ChangePasswordRequest): Promise<void> {
    try {
      const collection = database.getCollection(this.COLLECTION_NAME)
      
      // Get current user
      const user = await (collection as any).findOne({ _id: userId })
      
      if (!user) {
        throw new Error('User not found')
      }
      
      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(passwordData.currentPassword, user.password)
      
      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect')
      }
      
      // Hash new password
      const hashedNewPassword = await bcrypt.hash(passwordData.newPassword, this.SALT_ROUNDS)
      
      // Update password
      await (collection as any).updateOne(
        { _id: userId },
        { 
          $set: { 
            password: hashedNewPassword,
            updatedAt: new Date()
          }
        }
      )
      
      logger.info('Password changed successfully', { userId })
    } catch (error) {
      logger.error('Failed to change password', { userId, error: error instanceof Error ? error.message : error })
      throw error
    }
  }

  /**
   * Verify JWT token and return payload
   */
  verifyToken(token: string): JWTPayload {
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as any
      return JWTPayloadSchema.parse(payload)
    } catch (error) {
      logger.warn('Token verification failed', { error: error instanceof Error ? error.message : error })
      throw new Error('Invalid or expired token')
    }
  }

  /**
   * Generate JWT token
   */
  private generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
    return (jwt.sign as any)(
      payload, 
      env.JWT_SECRET, 
      { expiresIn: env.JWT_EXPIRES_IN }
    )
  }

  /**
   * Deactivate user account
   */
  async deactivateUser(userId: string): Promise<void> {
    try {
      const collection = database.getCollection(this.COLLECTION_NAME)
      
      await (collection as any).updateOne(
        { _id: userId },
        { 
          $set: { 
            isActive: false,
            updatedAt: new Date()
          }
        }
      )
      
      logger.info('User account deactivated', { userId })
    } catch (error) {
      logger.error('Failed to deactivate user', { userId, error: error instanceof Error ? error.message : error })
      throw error
    }
  }
}

export const authService = new AuthService()
export default authService 