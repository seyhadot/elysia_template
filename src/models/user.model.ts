import { z } from 'zod'

/**
 * User model and validation schemas using Zod
 */

// Base user schema for database storage
export const UserSchema = z.object({
  _id: z.string().optional(),
  email: z.string().email('Invalid email format'),
  username: z.string().min(3, 'Username must be at least 3 characters').max(30, 'Username must be less than 30 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  isActive: z.boolean().default(true),
  role: z.enum(['user', 'admin']).default('user'),
  createdAt: z.date().default(() => new Date()),
  updatedAt: z.date().default(() => new Date()),
  lastLoginAt: z.date().optional()
})

// Registration schema - used for user registration
export const RegisterSchema = z.object({
  email: z.string().email('Invalid email format'),
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  confirmPassword: z.string(),
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50)
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
})

// Login schema - accepts either email or username
export const LoginSchema = z.object({
  identifier: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required')
})

// Update user profile schema
export const UpdateUserSchema = z.object({
  firstName: z.string().min(1, 'First name is required').max(50).optional(),
  lastName: z.string().min(1, 'Last name is required').max(50).optional(),
  username: z.string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .optional()
})

// Change password schema
export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one lowercase letter, one uppercase letter, and one number'),
  confirmPassword: z.string()
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
})

// User response schema (without sensitive data)
export const UserResponseSchema = UserSchema.omit({ password: true })

// Types exported for use throughout the application
export type User = z.infer<typeof UserSchema>
export type RegisterRequest = z.infer<typeof RegisterSchema>
export type LoginRequest = z.infer<typeof LoginSchema>
export type UpdateUserRequest = z.infer<typeof UpdateUserSchema>
export type ChangePasswordRequest = z.infer<typeof ChangePasswordSchema>
export type UserResponse = z.infer<typeof UserResponseSchema>

// JWT payload schema
export const JWTPayloadSchema = z.object({
  userId: z.string(),
  email: z.string().email(),
  username: z.string(),
  role: z.enum(['user', 'admin']),
  iat: z.number().optional(),
  exp: z.number().optional()
})

export type JWTPayload = z.infer<typeof JWTPayloadSchema> 