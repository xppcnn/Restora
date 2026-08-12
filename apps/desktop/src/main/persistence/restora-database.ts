import Database from 'better-sqlite3'
import { asc, eq, gt } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/better-sqlite3'

import { behaviorEvents, projectionCheckpoints, runtimeState, settings } from './schema'

export type NewBehaviorEvent = {
  eventId: string
  type: string
  occurredAtMs: number
  schemaVersion: number
  payload: unknown
}

export type PersistedBehaviorEvent = NewBehaviorEvent & {
  sequence: number
}

export type ProjectionCheckpoint = {
  projection: string
  lastSequence: number
  schemaVersion: number
  value: unknown
  updatedAtMs: number
}

export class RestoraDatabase {
  readonly #sqlite: Database.Database
  readonly #orm: ReturnType<typeof drizzle>

  constructor(sqlite: Database.Database) {
    this.#sqlite = sqlite
    this.#orm = drizzle(sqlite)
  }

  migrate(): void {
    this.#sqlite.pragma('foreign_keys = ON')
    this.#sqlite.pragma('busy_timeout = 5000')
    if (this.#sqlite.name !== ':memory:') {
      this.#sqlite.pragma('journal_mode = WAL')
    }

    try {
      this.#sqlite.exec(`BEGIN IMMEDIATE;`)
      this.#sqlite.exec(`
      CREATE TABLE IF NOT EXISTS behavior_events (
        sequence INTEGER PRIMARY KEY AUTOINCREMENT,
        event_id TEXT UNIQUE NOT NULL,
        type TEXT NOT NULL,
        occurred_at_ms INTEGER NOT NULL,
        schema_version INTEGER NOT NULL,
        payload_json TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS behavior_events_occurred_at_idx
        ON behavior_events (occurred_at_ms);
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at_ms INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS runtime_state (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at_ms INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS projection_checkpoints (
        projection TEXT PRIMARY KEY,
        last_sequence INTEGER NOT NULL,
        schema_version INTEGER NOT NULL,
        value_json TEXT NOT NULL,
        updated_at_ms INTEGER NOT NULL
      );
      PRAGMA user_version = 1;
      `)
      this.#sqlite.exec('COMMIT;')
      const version = this.#sqlite.pragma('user_version', { simple: true }) as number
      if (version !== 1) throw new Error('DATABASE_SCHEMA_VERSION_MISMATCH')
    } catch (error) {
      if (this.#sqlite.inTransaction) this.#sqlite.exec('ROLLBACK;')
      throw error
    }
  }

  appendEvent(event: NewBehaviorEvent): PersistedBehaviorEvent {
    const rows = this.#orm
      .insert(behaviorEvents)
      .values({
        eventId: event.eventId,
        type: event.type,
        occurredAtMs: event.occurredAtMs,
        schemaVersion: event.schemaVersion,
        payloadJson: JSON.stringify(event.payload)
      })
      .returning({ sequence: behaviorEvents.sequence })
      .all()

    const inserted = rows[0]
    if (!inserted) {
      throw new Error('EVENT_APPEND_FAILED')
    }

    return { ...event, sequence: inserted.sequence }
  }

  listEventsAfter(sequence: number): PersistedBehaviorEvent[] {
    return this.#orm
      .select()
      .from(behaviorEvents)
      .where(gt(behaviorEvents.sequence, sequence))
      .orderBy(asc(behaviorEvents.sequence))
      .all()
      .map((row) => ({
        sequence: row.sequence,
        eventId: row.eventId,
        type: row.type,
        occurredAtMs: row.occurredAtMs,
        schemaVersion: row.schemaVersion,
        payload: JSON.parse(row.payloadJson) as unknown
      }))
  }

  getLastEventSequence(): number {
    const row = this.#sqlite
      .prepare('SELECT MAX(sequence) AS sequence FROM behavior_events')
      .get() as { sequence: number | null } | undefined
    return row?.sequence ?? 0
  }

  getProjectionCheckpoint(projection: string): ProjectionCheckpoint | undefined {
    const row = this.#orm
      .select()
      .from(projectionCheckpoints)
      .where(eq(projectionCheckpoints.projection, projection))
      .get()
    return row
      ? {
          projection: row.projection,
          lastSequence: row.lastSequence,
          schemaVersion: row.schemaVersion,
          value: JSON.parse(row.valueJson) as unknown,
          updatedAtMs: row.updatedAtMs
        }
      : undefined
  }

  setProjectionCheckpoint(
    projection: string,
    lastSequence: number,
    schemaVersion: number,
    value: unknown,
    updatedAtMs: number
  ): void {
    const valueJson = JSON.stringify(value)
    this.#orm
      .insert(projectionCheckpoints)
      .values({ projection, lastSequence, schemaVersion, valueJson, updatedAtMs })
      .onConflictDoUpdate({
        target: projectionCheckpoints.projection,
        set: { lastSequence, schemaVersion, valueJson, updatedAtMs }
      })
      .run()
  }

  getSetting(key: string): unknown | undefined {
    const row = this.#orm.select().from(settings).where(eq(settings.key, key)).get()
    return row ? (JSON.parse(row.valueJson) as unknown) : undefined
  }

  setSetting(key: string, value: unknown, updatedAtMs: number): void {
    this.#orm
      .insert(settings)
      .values({ key, valueJson: JSON.stringify(value), updatedAtMs })
      .onConflictDoUpdate({
        target: settings.key,
        set: { valueJson: JSON.stringify(value), updatedAtMs }
      })
      .run()
  }

  getRuntimeState(key: string): unknown | undefined {
    const row = this.#orm.select().from(runtimeState).where(eq(runtimeState.key, key)).get()
    return row ? (JSON.parse(row.valueJson) as unknown) : undefined
  }

  setRuntimeState(key: string, value: unknown, updatedAtMs: number): void {
    this.#orm
      .insert(runtimeState)
      .values({ key, valueJson: JSON.stringify(value), updatedAtMs })
      .onConflictDoUpdate({
        target: runtimeState.key,
        set: { valueJson: JSON.stringify(value), updatedAtMs }
      })
      .run()
  }

  clearHistory(): void {
    this.#sqlite.transaction(() => {
      this.#orm.delete(behaviorEvents).run()
      this.#orm.delete(projectionCheckpoints).run()
      this.#orm.delete(runtimeState).run()
    })()
    this.#sqlite.pragma('wal_checkpoint(TRUNCATE)')
    this.#sqlite.exec('VACUUM')
  }

  resetApplication(): void {
    this.clearHistory()
    this.#orm.delete(settings).run()
    this.#sqlite.pragma('wal_checkpoint(TRUNCATE)')
  }

  close(): void {
    if (!this.#sqlite.open) return
    this.#sqlite.pragma('wal_checkpoint(TRUNCATE)')
    this.#sqlite.close()
  }
}
