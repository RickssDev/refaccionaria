import { redact } from '../../shared/observability/redact'

export const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const
export type LogLevel = (typeof LOG_LEVELS)[number]

/** Nivel de `LOG_LEVEL`; `info` si falta o no es válido. */
export function parseLogLevel(input: string | undefined): LogLevel {
  const level = (input ?? '').trim().toLowerCase()
  return (LOG_LEVELS as readonly string[]).includes(level) ? (level as LogLevel) : 'info'
}

export type Logger = Record<LogLevel, (message: string, context?: Record<string, unknown>) => void>

export type LoggerOptions = {
  level: LogLevel
  requestId: string
  actorId?: string
  /** Destino de cada línea; por defecto la consola del Worker. */
  write?: (line: string) => void
}

/** Logger estructurado: una línea JSON por evento, con `request_id` y contexto enmascarado (P14). */
export function createLogger({ level, requestId, actorId, write = (l) => console.log(l) }: LoggerOptions): Logger {
  const min = LOG_LEVELS.indexOf(level)
  const emit = (lvl: LogLevel) => (message: string, context?: Record<string, unknown>) => {
    if (LOG_LEVELS.indexOf(lvl) < min) return
    write(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: lvl,
        request_id: requestId,
        ...(actorId === undefined ? {} : { actor_id: actorId }),
        message,
        ...(context === undefined ? {} : { context: redact(context) }),
      }),
    )
  }
  return { debug: emit('debug'), info: emit('info'), warn: emit('warn'), error: emit('error') }
}
