import Database from 'better-sqlite3'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { backupBeforeMigration } from './migration-backup'

describe('backupBeforeMigration', () => {
  let directory: string | undefined
  let sqlite: Database.Database | undefined

  afterEach(() => {
    sqlite?.close()
    sqlite = undefined
    vi.restoreAllMocks()
    if (directory) rmSync(directory, { recursive: true, force: true })
  })

  it('creates a recoverable pre-migration backup and retains only the newest two', async () => {
    directory = mkdtempSync(join(tmpdir(), 'restora-migration-'))
    const databasePath = join(directory, 'restora.sqlite')
    sqlite = new Database(databasePath)
    sqlite.exec(
      "CREATE TABLE legacy_value (value TEXT NOT NULL); INSERT INTO legacy_value VALUES ('kept');"
    )
    const now = vi.spyOn(Date, 'now')
    now.mockReturnValueOnce(1_000).mockReturnValueOnce(2_000).mockReturnValueOnce(3_000)

    await backupBeforeMigration(sqlite, databasePath, true)
    await backupBeforeMigration(sqlite, databasePath, true)
    await backupBeforeMigration(sqlite, databasePath, true)

    const backupDirectory = join(directory, 'migration-backups')
    const backups = readdirSync(backupDirectory).sort()
    expect(backups).toHaveLength(2)
    const backup = new Database(join(backupDirectory, backups.at(-1)!))
    expect(backup.prepare('SELECT value FROM legacy_value').pluck().get()).toBe('kept')
    backup.close()
  })
})
