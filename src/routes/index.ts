import { Elysia } from 'elysia'
import authRoutes from './auth.routes'

/**
 * Main routes configuration
 * Organizes all API routes under versioned prefixes
 */
export const routes = new Elysia({ prefix: '/api/v1' })
  .use(authRoutes)

export default routes
