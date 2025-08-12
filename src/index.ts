import { Elysia } from "elysia";
import { env } from "./config/env";
import logger from "./utils/logger";

import routes from './routes'
import database from "./utils/database";
import ResponseHelper from "./utils/response";
import { GracefulShutdown, setupGracefulShutdown } from "./utils/shutdown";

logger.info('Starting core service', { environment: env.NODE_ENV, port: env.PORT })

// Initialize database connection
try {
  await database.connect()
  logger.info('Database connected successfully')
} catch (error) {
  logger.error('Failed to connect to database', { error })
  process.exit(1)
}

const app = new Elysia()
  .get('/health', () => {
    logger.debug('Health endpoint accessed')
    return ResponseHelper.success({ 
      status: 'healthy', 
      service: 'core',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    })
  })
  .use(routes)
  .onError(({ error: err }) => {
    const errorMessage = err instanceof Error ? err.message : String(err)
    const errorStack = err instanceof Error ? err.stack : undefined
    logger.error('Core service error occurred', { error: errorMessage, stack: errorStack })
    return ResponseHelper.error('INTERNAL_ERROR', 'An unexpected error occurred')
  })
  .listen(env.PORT)


  logger.info('Core service started successfully', { 
    hostname: app.server?.hostname, 
    port: app.server?.port,
    environment: env.NODE_ENV
  })
  
  // Setup graceful shutdown
  const shutdown = setupGracefulShutdown('core', { timeout: 15000 })
  shutdown.addCleanupTask(GracefulShutdown.createServerCleanupTask(app, 'khema'))
  shutdown.addCleanupTask(async () => {
    logger.info('Disconnecting from database')
    await database.disconnect()
    logger.info('Core service cleanup completed')
  })
  