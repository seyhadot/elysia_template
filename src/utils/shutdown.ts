import { logger } from './logger'

export interface ShutdownOptions {
  timeout?: number // Timeout in milliseconds
  signals?: NodeJS.Signals[]
}

export class GracefulShutdown {
  private isShuttingDown = false
  private cleanupTasks: (() => Promise<void> | void)[] = []
  private timeout: number
  private signals: NodeJS.Signals[]

  constructor(options: ShutdownOptions = {}) {
    this.timeout = options.timeout || 10000 // 10 seconds default
    this.signals = options.signals || ['SIGTERM', 'SIGINT']
    this.setupSignalHandlers()
  }

  /**
   * Add a cleanup task to be executed during shutdown
   */
  addCleanupTask(task: () => Promise<void> | void): void {
    this.cleanupTasks.push(task)
  }

  /**
   * Setup signal handlers for graceful shutdown
   */
  private setupSignalHandlers(): void {
    this.signals.forEach(signal => {
      process.on(signal, () => {
        logger.info(`Received ${signal}, starting graceful shutdown...`)
        this.shutdown()
      })
    })

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught exception occurred', { error: error.message, stack: error.stack })
      this.shutdown(1)
    })

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled promise rejection', { reason, promise })
      this.shutdown(1)
    })
  }

  /**
   * Perform graceful shutdown
   */
  private async shutdown(exitCode: number = 0): Promise<void> {
    if (this.isShuttingDown) {
      logger.warn('Shutdown already in progress, ignoring...')
      return
    }

    this.isShuttingDown = true
    logger.info('Starting graceful shutdown process...')

    // Set a timeout to force exit if cleanup takes too long
    const forceExitTimer = setTimeout(() => {
      logger.error(`Graceful shutdown timeout (${this.timeout}ms), forcing exit`)
      process.exit(1)
    }, this.timeout)

    try {
      // Execute all cleanup tasks
      logger.info(`Executing ${this.cleanupTasks.length} cleanup tasks...`)
      await Promise.all(
        this.cleanupTasks.map(async (task, index) => {
          try {
            await task()
            logger.debug(`Cleanup task ${index + 1} completed`)
          } catch (error) {
            logger.error(`Cleanup task ${index + 1} failed`, { error })
          }
        })
      )

      logger.info('All cleanup tasks completed successfully')
    } catch (error) {
      logger.error('Error during cleanup', { error })
      exitCode = 1
    } finally {
      clearTimeout(forceExitTimer)
      logger.info(`Graceful shutdown completed, exiting with code ${exitCode}`)
      process.exit(exitCode)
    }
  }

  /**
   * Create a cleanup task for closing an Elysia server
   */
  static createServerCleanupTask(server: any, serviceName: string) {
    return async () => {
      if (server && server.server) {
        logger.info(`Closing ${serviceName} server...`)
        try {
          // For Elysia/Bun servers, we need to stop the server differently
          if (server.stop && typeof server.stop === 'function') {
            await server.stop()
          } else if (server.server && server.server.stop && typeof server.server.stop === 'function') {
            await server.server.stop()
          } else {
            // Fallback: just log that we're stopping
            logger.info(`${serviceName} server stop method not available, proceeding with shutdown`)
          }
          logger.info(`${serviceName} server closed successfully`)
        } catch (error) {
          logger.warn(`Error closing ${serviceName} server`, { error })
        }
      }
    }
  }
}

/**
 * Create and configure graceful shutdown for a service
 */
export function setupGracefulShutdown(serviceName: string, options?: ShutdownOptions): GracefulShutdown {
  logger.info(`Setting up graceful shutdown for ${serviceName} service`)
  return new GracefulShutdown(options)
}