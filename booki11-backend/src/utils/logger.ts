import winston from 'winston';

const enumerateErrorFormat = winston.format((info) => {
  if (info instanceof Error) {
    return Object.assign({}, info, { message: info.message, stack: info.stack });
  }
  return info;
});

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    enumerateErrorFormat(),
    winston.format.timestamp(),
    winston.format.printf(({ level, message, timestamp, stack, ...meta }) => {
      const base = `${timestamp} ${level}: ${message}`;
      const rest = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
      const stk = stack ? `\n${stack}` : '';
      return base + rest + stk;
    })
  ),
  transports: [new winston.transports.Console()],
});

export default logger;


