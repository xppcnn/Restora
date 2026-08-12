import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { LocalDiagnostics } from './local-diagnostics'

describe('LocalDiagnostics', () => {
  let directory: string | undefined

  afterEach(() => {
    if (directory) rmSync(directory, { recursive: true, force: true })
  })

  it('redacts secrets and absolute paths from local diagnostic details', () => {
    directory = mkdtempSync(join(tmpdir(), 'restora-diagnostics-'))
    const diagnostics = new LocalDiagnostics(directory)

    diagnostics.error('STARTUP_FAILED', {
      message: 'failed at /Users/example/private/data.sqlite with sk-secret-value'
    })

    const log = readFileSync(join(directory, 'restora.log'), 'utf8')
    expect(log).toContain('STARTUP_FAILED')
    expect(log).toContain('<path>')
    expect(log).toContain('<secret>')
    expect(log).not.toContain('/Users/example')
    expect(log).not.toContain('sk-secret-value')
  })

  it('bounds local logs by rotating a fixed number of files', () => {
    directory = mkdtempSync(join(tmpdir(), 'restora-diagnostics-'))
    const diagnostics = new LocalDiagnostics(directory, { maxFileBytes: 180, retainedFiles: 2 })

    for (let index = 0; index < 20; index += 1) {
      diagnostics.info('CHECKPOINT_SAVED', { index, note: 'bounded diagnostic line' })
    }

    expect(
      readdirSync(directory)
        .filter((name) => name.startsWith('restora.log'))
        .sort()
    ).toEqual(['restora.log', 'restora.log.1', 'restora.log.2'])
  })
})
