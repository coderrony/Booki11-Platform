/**
 * Edge Runtime compatible logging utility
 * Simplified logger that works in Edge Runtime environments (middleware, edge functions)
 * Does not attempt file operations or use Node.js modules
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
 * Edge Runtime compatible logger
 * Simplified version that only uses console methods
 */
class EdgeLogger {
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
  }

  /**
   * Log error messages
   */
  error(message: string, error?: Error | any): void {
    this.log(LogLevel.ERROR, 'Auth', message, error);
  }

  /**
   * Log warning messages
   */
  warn(message: string): void {
    this.log(LogLevel.WARN, 'Auth', message);
  }

  /**
   * Log info messages
   */
  info(message: string): void {
    this.log(LogLevel.INFO, 'Auth', message);
  }

  /**
   * Log HTTP requests
   */
  http(message: string): void {
    this.log(LogLevel.HTTP, 'Auth', message);
  }

  /**
   * Log debug messages
   */
  debug(message: string): void {
    this.log(LogLevel.DEBUG, 'Auth', message);
  }
}

// Create singleton logger instance
const edgeLogger = new EdgeLogger();

export default edgeLogger;
