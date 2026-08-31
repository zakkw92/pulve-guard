export enum LogLevel {
  ERROR = "ERROR",
  WARN = "WARN",
  INFO = "INFO",
}

interface LogEntry {
  level: LogLevel;
  message: string;
  error?: Error | unknown;
  timestamp: string;
  context?: Record<string, unknown>;
}

class Logger {
  private logs: LogEntry[] = [];

  private createEntry(
    level: LogLevel,
    message: string,
    error?: Error | unknown,
    context?: Record<string, unknown>,
  ): LogEntry {
    return {
      level,
      message,
      error,
      timestamp: new Date().toISOString(),
      context,
    };
  }

  error(
    message: string,
    error?: Error | unknown,
    context?: Record<string, unknown>,
  ) {
    const entry = this.createEntry(LogLevel.ERROR, message, error, context);
    this.logs.push(entry);
    console.error(`[${entry.timestamp}] ${message}`, error, context);
  }

  warn(message: string, context?: Record<string, unknown>) {
    const entry = this.createEntry(LogLevel.WARN, message, undefined, context);
    this.logs.push(entry);
    console.warn(`[${entry.timestamp}] ${message}`, context);
  }

  info(message: string, context?: Record<string, unknown>) {
    const entry = this.createEntry(LogLevel.INFO, message, undefined, context);
    console.log(`[${entry.timestamp}] ${message}`, context);
  }

  getLogs(): LogEntry[] {
    return this.logs;
  }

  clearLogs() {
    this.logs = [];
  }
}

export const logger = new Logger();
