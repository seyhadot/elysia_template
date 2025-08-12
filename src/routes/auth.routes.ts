import { Elysia } from 'elysia'
import authController from '../controllers/auth.controller'
import authMiddleware from '../middleware/auth.middleware'

/**
 * Authentication routes
 */
export const authRoutes = new Elysia({ prefix: '/auth' })
  // Public routes - no authentication required
  .post('/register', (context) => authController.register(context))
  .post('/login', (context) => authController.login(context))
  
  // Protected routes - authentication required
  .guard({ beforeHandle: authMiddleware }, (app) =>
    app
      .get('/profile', (context) => authController.getProfile(context))
      .put('/profile', (context) => authController.updateProfile(context))
      .post('/change-password', (context) => authController.changePassword(context))
      .post('/logout', (context) => authController.logout(context))
      .delete('/deactivate', (context) => authController.deactivateAccount(context))
  )

export default authRoutes 