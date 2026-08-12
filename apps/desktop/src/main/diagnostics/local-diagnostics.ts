import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

type DiagnosticValue = string | number | boolean | null
type DiagnosticDetails = Record<string, DiagnosticValue>
type DiagnosticOptions = {
  maxFileBytes?: number
  retainedFiles?: number
}

const redact = (value: string): string =>
  value
    .replace(/(?:\/Users|\/private|\/var|\/tmp)\/[^\s]+/g, '<path>')
    .replace(/[A-Za-z]:\\[^\s]+/g, '<path>')
    .replace(/\b(?:sk|key)-[A-Za-z0-9_-]{6,}\b/g, '<secret>')
    .slice(0, 240)

export class LocalDiagnostics {
  readonly #path: string
  readonly #maxFileBytes: number
  readonly #retainedFiles: number

  constructor(directory: string, options: DiagnosticOptions = {}) {
    mkdirSync(directory, { recursive: true })
    this.#path = join(directory, 'restora.log')
    this.#maxFileBytes = options.maxFileBytes ?? 256 * 1024
    this.#retainedFiles = options.retainedFiles ?? 2
  }

  info(code: string, details: DiagnosticDetails = {}): void {
    this.#write('info', code, details)
  }

  error(code: string, details: DiagnosticDetails = {}): void {
    this.#write('error', code, details)
  }

  #write(level: 'info' | 'error', code: string, details: DiagnosticDetails): void {
    const safeDetails = Object.fromEntries(
      Object.entries(details).map(([key, value]) => [
        key,
        typeof value === 'string' ? redact(value) : value
      ])
    )
    const line = `${JSON.stringify({ at: new Date().toISOString(), level, code, ...safeDetails })}\n`
    this.#rotateIfNeeded(Buffer.byteLength(line))
    appendFileSync(this.#path, line, { encoding: 'utf8', mode: 0o600 })
  }

  #rotateIfNeeded(incomingBytes: number): void {
    if (
      !existsSync(this.#path) ||
      statSync(this.#path).size + incomingBytes <= this.#maxFileBytes
    ) {
      return
    }
    const oldest = `${this.#path}.${this.#retainedFiles}`
    if (existsSync(oldest)) unlinkSync(oldest)
    for (let index = this.#retainedFiles - 1; index >= 1; index -= 1) {
      const source = `${this.#path}.${index}`
      if (existsSync(source)) renameSync(source, `${this.#path}.${index + 1}`)
    }
    renameSync(this.#path, `${this.#path}.1`)
  }
}
