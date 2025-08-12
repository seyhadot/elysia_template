/**
 * Environment configuration with strict validation
 * No default values - all required environment variables must be provided
 */

interface Environment {
  NODE_ENV: string
  PORT: number
  MONGODB_URI: string
  LOG_LEVEL: string
  JWT_SECRET: string
  JWT_EXPIRES_IN: string
}

function validateEnv(): Environment {
  const errors: string[] = []
  
  // Required environment variables
  const NODE_ENV = process.env.NODE_ENV
  const PORT = process.env.PORT
  const MONGODB_URI = process.env.MONGODB_URI
  const LOG_LEVEL = process.env.LOG_LEVEL
  const JWT_SECRET = process.env.JWT_SECRET
  const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN
  
  // Validate NODE_ENV
  if (!NODE_ENV) {
    errors.push('NODE_ENV is required')
  }
  
  // Validate PORT
  if (!PORT) {
    errors.push('PORT is required')
  }
  
  const portNumber = PORT ? parseInt(PORT, 10) : NaN
  if (PORT && (isNaN(portNumber) || portNumber <= 0)) {
    errors.push('PORT must be a valid positive number')
  }
  
  // Validate MONGODB_URI
  if (!MONGODB_URI) {
    errors.push('MONGODB_URI is required')
  }
  
  // Validate LOG_LEVEL
  if (!LOG_LEVEL) {
    errors.push('LOG_LEVEL is required')
  }
  
  const validLogLevels = ['debug', 'info', 'warn', 'error']
  if (LOG_LEVEL && !validLogLevels.includes(LOG_LEVEL)) {
    errors.push(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')}`)
  }
  
  // Validate JWT_SECRET
  if (!JWT_SECRET) {
    errors.push('JWT_SECRET is required')
  }
  
  if (JWT_SECRET && JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long')
  }
  
  // Validate JWT_EXPIRES_IN
  if (!JWT_EXPIRES_IN) {
    errors.push('JWT_EXPIRES_IN is required')
  }
  
  // If there are validation errors, throw with all errors
  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.map(err => `  - ${err}`).join('\n')}`)
  }
  
  return {
    NODE_ENV: NODE_ENV!,
    PORT: portNumber,
    MONGODB_URI: MONGODB_URI!,
    LOG_LEVEL: LOG_LEVEL!,
    JWT_SECRET: JWT_SECRET!,
    JWT_EXPIRES_IN: JWT_EXPIRES_IN!
  }
}

// Validate and export environment configuration
export const env = validateEnv()
export default env 