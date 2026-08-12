import type Database from 'better-sqlite3'
import { mkdirSync, readdirSync, statSync, unlinkSync } from 'fs'
import { basename, dirname, join } from 'path'

const LATEST_SCHEMA_VERSION = 1

export async function backupBeforeMigration(
  sqlite: Database.Database,
  databasePath: string,
  existedWithData: boolean
): Promise<void> {
  const currentVersion = sqlite.pragma('user_version', { simple: true }) as number
  if (!existedWithData || currentVersion >= LATEST_SCHEMA_VERSION) return

  sqlite.pragma('wal_checkpoint(TRUNCATE)')
  const backupDirectory = join(dirname(databasePath), 'migration-backups')
  mkdirSync(backupDirectory, { recursive: true })
  const backupName = `${basename(databasePath)}.v${currentVersion}.${Date.now()}.backup`
  await sqlite.backup(join(backupDirectory, backupName))

  const backups = readdirSync(backupDirectory)
    .filter((name) => name.startsWith(`${basename(databasePath)}.`) && name.endsWith('.backup'))
    .map((name) => ({ name, modifiedAtMs: statSync(join(backupDirectory, name)).mtimeMs }))
    .sort((left, right) => right.modifiedAtMs - left.modifiedAtMs)

  for (const stale of backups.slice(2)) unlinkSync(join(backupDirectory, stale.name))
}
