import { MongoClient, Db, Collection, Document } from 'mongodb'
import { env } from '../config/env'
import { logger } from './logger'

// MongoDB database manager
class Database {
  private client: MongoClient | null = null
  private db: Db | null = null

  async connect(): Promise<void> {
    try {
      logger.info('Connecting to MongoDB...', { uri: env.MONGODB_URI.replace(/\/\/.*@/, '//***:***@') })
      
      this.client = new MongoClient(env.MONGODB_URI, {
        // Disable automatic ObjectId conversion
        // We'll use string IDs throughout the application
        forceServerObjectId: false,
      })

      await this.client.connect()
      
      // Extract database name from URI (already includes service-specific database name)
      const dbName = env.MONGODB_URI.split('/').pop()?.split('?')[0] || 'micro_core'
      this.db = this.client.db(dbName)
      
      // Test the connection
      await this.db.admin().ping()
      
      logger.info('Successfully connected to MongoDB', { database: dbName })
    } catch (error) {
      logger.error('Failed to connect to MongoDB:', error)
      throw error
    }
  }

  async disconnect(): Promise<void> {
      if (this.client) {
      logger.info('Disconnecting from MongoDB...')
        await this.client.close()
        this.client = null
        this.db = null
        logger.info('Disconnected from MongoDB')
    }
  }

  getDb(): Db {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.')
    }
    return this.db
  }

  getClient(): MongoClient {
    if (!this.client) {
      throw new Error('Database client not available. Call connect() first.')
    }
    return this.client
  }

  getCollection<T extends Document = Document>(name: string): Collection<T> {
    if (!this.db) {
      throw new Error('Database not connected. Call connect() first.')
    }
    return this.db.collection<T>(name)
  }

  collection(name: string): any {
    // Return the raw MongoDB collection as any to bypass Document constraint
    // This approach is safe since we manage our own document structure with string IDs
    return this.getDb().collection(name)
  }

  // Health check method
  async isHealthy(): Promise<boolean> {
    try {
      if (!this.db) return false
      await this.db.admin().ping()
      return true
    } catch {
      return false
    }
  }

  // Get database statistics
  async getStats(): Promise<any> {
    if (!this.db) throw new Error('Database not connected')
    return await this.db.stats()
  }
}



// Export singleton instance
export const database = new Database()
export default database

// Export the Database class type for dependency injection
export type { Database }

// Export types for convenience
export type { Db, Collection, MongoClient } from 'mongodb'
export { ObjectId } from 'mongodb'

// Graceful shutdown handling
process.on('SIGINT', async () => {
  logger.info('Received SIGINT, gracefully shutting down...')
  await database.disconnect()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  logger.info('Received SIGTERM, gracefully shutting down...')
  await database.disconnect()
  process.exit(0)
})