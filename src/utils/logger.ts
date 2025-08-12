import chalk from 'chalk'
import dayjs from 'dayjs'
import { env } from '../config/env'

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LoggerConfig {
  level: LogLevel
  enableTimestamp: boolean
  enableColors: boolean
}

class Logger {
  protected config: LoggerConfig

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = {
      level: env.LOG_LEVEL as LogLevel,
      enableTimestamp: true,
      enableColors: true,
      ...config,
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = ['debug', 'info', 'warn', 'error']
    return levels.indexOf(level) >= levels.indexOf(this.config.level)
  }

  private formatMessage(level: LogLevel, message: string, ...args: any[]): string {
    const timestamp = this.config.enableTimestamp
      ? `[${dayjs().format('YYYY-MM-DD HH:mm:ss')}]`
      : ''

    const levelStr = level.toUpperCase().padEnd(5)
    
    // Format arguments inline
    const formattedArgs = args.map(arg => {
      if (typeof arg === 'object' && arg !== null) {
        // Format objects as compact key-value pairs
        if (Array.isArray(arg)) {
          return `[${arg.join(', ')}]`
        }
        const pairs = Object.entries(arg).map(([key, value]) => `${key}=${value}`)
        return pairs.join(', ')
      }
      return String(arg)
    })
    
    const fullMessage = [message, ...formattedArgs].filter(Boolean).join(' ')

    if (!this.config.enableColors) {
      return `${timestamp} ${levelStr} ${fullMessage}`
    }

    const coloredLevel = this.getColoredLevel(level, levelStr)
    const coloredTimestamp = chalk.gray(timestamp)
    
    return `${coloredTimestamp} ${coloredLevel} ${fullMessage}`
  }

  private getColoredLevel(level: LogLevel, levelStr: string): string {
    switch (level) {
      case 'debug':
        return chalk.blue(levelStr)
      case 'info':
        return chalk.green(levelStr)
      case 'warn':
        return chalk.yellow(levelStr)
      case 'error':
        return chalk.red(levelStr)
      default:
        return levelStr
    }
  }

  debug(message: string, ...args: any[]): void {
    if (this.shouldLog('debug')) {
      console.log(this.formatMessage('debug', message, ...args))
    }
  }

  info(message: string, ...args: any[]): void {
    if (this.shouldLog('info')) {
      console.log(this.formatMessage('info', message, ...args))
    }
  }

  warn(message: string, ...args: any[]): void {
    if (this.shouldLog('warn')) {
      console.warn(this.formatMessage('warn', message, ...args))
    }
  }

  error(message: string, ...args: any[]): void {
    if (this.shouldLog('error')) {
      console.error(this.formatMessage('error', message, ...args))
    }
  }

  // Request logging helper
  request(method: string, url: string, statusCode?: number, responseTime?: number): void {
    const methodColored = this.config.enableColors ? this.getMethodColor(method) : method
    const statusColored = this.config.enableColors && statusCode 
      ? this.getStatusColor(statusCode) 
      : statusCode?.toString() || ''
    
    const responseTimeStr = responseTime ? `${responseTime}ms` : ''
    
    this.info(`${methodColored} ${url} ${statusColored} ${responseTimeStr}`.trim())
  }

  private getMethodColor(method: string): string {
    switch (method.toUpperCase()) {
      case 'GET':
        return chalk.green(method)
      case 'POST':
        return chalk.blue(method)
      case 'PUT':
        return chalk.yellow(method)
      case 'DELETE':
        return chalk.red(method)
      case 'PATCH':
        return chalk.magenta(method)
      default:
        return chalk.gray(method)
    }
  }

  private getStatusColor(status: number): string {
    if (status >= 200 && status < 300) {
      return chalk.green(status.toString())
    } else if (status >= 300 && status < 400) {
      return chalk.yellow(status.toString())
    } else if (status >= 400 && status < 500) {
      return chalk.red(status.toString())
    } else if (status >= 500) {
      return chalk.red.bold(status.toString())
    }
    return chalk.gray(status.toString())
  }
}

export const logger = new Logger()
export default logger

// Factory function to create named loggers
export function createLogger(level?: LogLevel): Logger {
  return new Logger({ level })
}
