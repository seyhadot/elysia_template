import { customAlphabet } from 'nanoid'

// Create hex alphabet generators
const hexAlphabet = '0123456789abcdef'
const nanoidHex24 = customAlphabet(hexAlphabet, 24)
const nanoidHex12 = customAlphabet(hexAlphabet, 12)

/**
 * Generate a hex-based ID using nanoid with custom alphabet
 * Returns a 24-character hex string (similar to MongoDB ObjectId length)
 */
export function generateId(): string {
  return nanoidHex24()
}

/**
 * Generate a shorter hex ID (12 characters)
 */
export function generateShortId(): string {
  return nanoidHex12()
}

/**
 * Validate if a string is a valid hex ID
 */
export function isValidId(id: string): boolean {
  // Check if it's a 24-character hex string
  return /^[0-9a-f]{24}$/i.test(id)
}

/**
 * Validate if a string is a valid short hex ID
 */
export function isValidShortId(id: string): boolean {
  // Check if it's a 12-character hex string
  return /^[0-9a-f]{12}$/i.test(id)
}

export default {
  generateId,
  generateShortId,
  isValidId,
  isValidShortId,
}
