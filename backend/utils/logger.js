// ================================================
// LOGGER UTILITY
// ================================================

const LOG_LEVELS = {
  ERROR: '\x1b[31m[ERROR]\x1b[0m',
  WARN: '\x1b[33m[WARN]\x1b[0m',
  INFO: '\x1b[36m[INFO]\x1b[0m',
  DEBUG: '\x1b[35m[DEBUG]\x1b[0m',
  SUCCESS: '\x1b[32m[SUCCESS]\x1b[0m',
};

const timestamp = () => new Date().toISOString();

const logger = {
  error: (msg, ...args) => console.error(`${timestamp()} ${LOG_LEVELS.ERROR} ${msg}`, ...args),
  warn: (msg, ...args) => console.warn(`${timestamp()} ${LOG_LEVELS.WARN} ${msg}`, ...args),
  info: (msg, ...args) => console.info(`${timestamp()} ${LOG_LEVELS.INFO} ${msg}`, ...args),
  debug: (msg, ...args) => console.debug(`${timestamp()} ${LOG_LEVELS.DEBUG} ${msg}`, ...args),
  success: (msg, ...args) => console.log(`${timestamp()} ${LOG_LEVELS.SUCCESS} ${msg}`, ...args),
};

module.exports = logger;
