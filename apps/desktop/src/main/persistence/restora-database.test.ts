import Database from 'better-sqlite3'
import { afterEach, describe, expect, it } from 'vitest'

import { RestoraDatabase } from './restora-database'

describe('RestoraDatabase', () => {
  let sqlite: Database.Database | undefined

  afterEach(() => sqlite?.close())

  it('orders behavior events by SQLite sequence even when wall timestamps match', () => {
    sqlite = new Database(':memory:')
    const database = new RestoraDatabase(sqlite)
    database.migrate()

    database.appendEvent({
      eventId: 'f1ac66b1-10ea-49f9-8cf2-1360999c7490',
      type: 'work_cycle_started',
      occurredAtMs: 1_700_000_000_000,
      schemaVersion: 1,
      payload: {}
    })
    database.appendEvent({
      eventId: '5b0c09fe-d299-4e85-9240-f00803a6f11d',
      type: 'break_required',
      occurredAtMs: 1_700_000_000_000,
      schemaVersion: 1,
      payload: { workProgressMs: 60_000 }
    })

    expect(database.listEventsAfter(0)).toMatchObject([
      { sequence: 1, type: 'work_cycle_started', payload: {} },
      { sequence: 2, type: 'break_required', payload: { workProgressMs: 60_000 } }
    ])
  })

  it('stores current settings independently from the behavior event stream', () => {
    sqlite = new Database(':memory:')
    const database = new RestoraDatabase(sqlite)
    database.migrate()

    database.setSetting('appearance', { theme: 'dark' }, 1_700_000_000_000)

    expect(database.getSetting('appearance')).toEqual({ theme: 'dark' })
    expect(database.listEventsAfter(0)).toEqual([])
  })

  it('stores rebuildable projection checkpoints and clears them without deleting settings', () => {
    sqlite = new Database(':memory:')
    const database = new RestoraDatabase(sqlite)
    database.migrate()
    database.setSetting('appearance', { theme: 'dark' }, 1)
    database.setProjectionCheckpoint('today', 12, 1, { activeWorkMs: 4_000 }, 2)

    expect(database.getProjectionCheckpoint('today')).toEqual({
      projection: 'today',
      lastSequence: 12,
      schemaVersion: 1,
      value: { activeWorkMs: 4_000 },
      updatedAtMs: 2
    })

    database.clearHistory()

    expect(database.getProjectionCheckpoint('today')).toBeUndefined()
    expect(database.getSetting('appearance')).toEqual({ theme: 'dark' })
  })
})
