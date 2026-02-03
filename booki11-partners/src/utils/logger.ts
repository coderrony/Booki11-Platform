/**
 * Browser-safe logging utility for comprehensive application logging
 * Provides structured logging across different levels and components
 * Compatible with both server-side and client-side environments
 */

// Define log levels with priorities
enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  HTTP = 3,
  DEBUG = 4,
}

// Define colors for console output
const logColors = {
  [LogLevel.ERROR]: '\x1b[31m', // Red
  [LogLevel.WARN]: '\x1b[33m',  // Yellow
  [LogLevel.INFO]: '\x1b[32m',  // Green
  [LogLevel.HTTP]: '\x1b[35m',  // Magenta
  [LogLevel.DEBUG]: '\x1b[37m', // White
};

const resetColor = '\x1b[0m';

/**
 * Browser-safe logger that works in both client and server environments
 */
class BrowserSafeLogger {
  private level: LogLevel;

  constructor() {
    this.level = process.env.NODE_ENV === 'development' ? LogLevel.DEBUG : LogLevel.WARN;
  }

  private shouldLog(level: LogLevel): boolean {
    return level <= this.level;
  }

  private formatMessage(level: LogLevel, context: string, message: string): string {
    const timestamp = new Date().toISOString();
    const levelName = LogLevel[level];
    return `${timestamp} [${context}] ${levelName}: ${message}`;
  }

  private log(level: LogLevel, context: string, message: string, error?: Error | any): void {
    if (!this.shouldLog(level)) return;

    const formattedMessage = this.formatMessage(level, context, message);
    const color = logColors[level];
    const coloredMessage = `${color}${formattedMessage}${resetColor}`;

    // Use appropriate console method based on log level
    switch (level) {
      case LogLevel.ERROR:
        console.error(coloredMessage);
        if (error) {
          console.error('Error details:', error);
          if (error.stack) console.error('Stack trace:', error.stack);
        }
        break;
      case LogLevel.WARN:
        // console.warn(coloredMessage);
        break;
      case LogLevel.INFO:
      case LogLevel.HTTP:
        // console.info(coloredMessage);
        break;
      case LogLevel.DEBUG:
        // console.debug(coloredMessage);
        break;
      default:
        // console.log(coloredMessage);
    }

    // In server environment, also attempt to write to file
    if (typeof window === 'undefined' && level <= LogLevel.ERROR) {
      this.writeToFileIfPossible(formattedMessage, error);
    }
  }

  private async writeToFileIfPossible(message: string, error?: Error | any): Promise<void> {
    try {
      // Skip file writing in Edge Runtime, browser, or middleware
      if (typeof window !== 'undefined' || 
          process.env.NEXT_RUNTIME === 'edge' || 
          typeof process === 'undefined' ||
          typeof process.versions === 'undefined' ||
          !process.versions.node) {
        return;
      }

      // Only attempt file writing in Node.js server environment
      // Use dynamic import with conditional check to prevent client-side bundling
      if (typeof window === 'undefined' && typeof require !== 'undefined') {
        // Use require to avoid webpack static analysis
        const fs = await import('fs').catch(() => null);
        if (!fs) return;

        const logEntry = {
          timestamp: new Date().toISOString(),
          message,
          error: error ? {
            message: error.message,
            stack: error.stack,
          } : undefined,
        };

        const logLine = JSON.stringify(logEntry) + '\n';
        
        // Ensure logs directory exists
        try {
          await fs.promises.mkdir('logs', { recursive: true });
          await fs.promises.appendFile('logs/error.log', logLine);
        } catch (fileError) {
          // Silently fail file writing to avoid infinite loops
          console.error('Failed to write to log file:', fileError);
        }
      }
    } catch {
      // Silently fail if fs is not available
    }
  }

  error(context: string, message: string, error?: Error | any): void {
    this.log(LogLevel.ERROR, context, message, error);
  }

  warn(context: string, message: string): void {
    this.log(LogLevel.WARN, context, message);
  }

  info(context: string, message: string): void {
    this.log(LogLevel.INFO, context, message);
  }

  http(context: string, message: string): void {
    this.log(LogLevel.HTTP, context, message);
  }

  debug(context: string, message: string): void {
    this.log(LogLevel.DEBUG, context, message);
  }
}

// Create singleton logger instance
const browserSafeLogger = new BrowserSafeLogger();

/**
 * Logger class with methods for different log levels and contexts
 * Uses the browser-safe logger internally
 */
export class Logger {
  private context: string;

  constructor(context: string = 'Application') {
    this.context = context;
  }

  /**
   * Log error messages
   */
  error(message: string, error?: Error | any): void {
    browserSafeLogger.error(this.context, message, error);
  }

  /**
   * Log warning messages
   */
  warn(message: string): void {
    browserSafeLogger.warn(this.context, message);
  }

  /**
   * Log informational messages
   */
  info(message: string): void {
    browserSafeLogger.info(this.context, message);
  }

  /**
   * Log HTTP request/response messages
   */
  http(message: string): void {
    browserSafeLogger.http(this.context, message);
  }

  /**
   * Log debug messages (development only)
   */
  debug(message: string): void {
    browserSafeLogger.debug(this.context, message);
  }

  /**
   * Log authentication events
   */
  auth(message: string, userId?: string): void {
    const logMessage = userId 
      ? `Auth: ${message} - User: ${userId}`
      : `Auth: ${message}`;
    browserSafeLogger.info(this.context, logMessage);
  }

  /**
   * Log route access and navigation
   */
  route(message: string, path?: string, userRole?: string): void {
    const logMessage = `Route: ${message}` +
      (path ? ` - Path: ${path}` : '') +
      (userRole ? ` - Role: ${userRole}` : '');
    browserSafeLogger.info(this.context, logMessage);
  }

  /**
   * Log database operations
   */
  database(message: string, operation?: string): void {
    const logMessage = operation 
      ? `DB ${operation}: ${message}`
      : `DB: ${message}`;
    browserSafeLogger.info(this.context, logMessage);
  }

  /**
   * Log business logic operations
   */
  business(message: string, operation?: string): void {
    const logMessage = operation 
      ? `Business ${operation}: ${message}`
      : `Business: ${message}`;
    browserSafeLogger.info(this.context, logMessage);
  }
}

// Export pre-configured logger instances for common contexts
export const authLogger = new Logger('Authentication');
export const routeLogger = new Logger('Routing');
export const dashboardLogger = new Logger('Dashboard');
export const apiLogger = new Logger('API');
export const middlewareLogger = new Logger('Middleware');

// Export default logger instance
const defaultLogger = new Logger();
export default defaultLogger;
