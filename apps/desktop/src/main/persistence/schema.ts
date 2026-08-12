import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const behaviorEvents = sqliteTable('behavior_events', {
  sequence: integer('sequence').primaryKey({ autoIncrement: true }),
  eventId: text('event_id').notNull().unique(),
  type: text('type').notNull(),
  occurredAtMs: integer('occurred_at_ms').notNull(),
  schemaVersion: integer('schema_version').notNull(),
  payloadJson: text('payload_json').notNull()
})

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedAtMs: integer('updated_at_ms').notNull()
})

export const runtimeState = sqliteTable('runtime_state', {
  key: text('key').primaryKey(),
  valueJson: text('value_json').notNull(),
  updatedAtMs: integer('updated_at_ms').notNull()
})

export const projectionCheckpoints = sqliteTable('projection_checkpoints', {
  projection: text('projection').primaryKey(),
  lastSequence: integer('last_sequence').notNull(),
  schemaVersion: integer('schema_version').notNull(),
  valueJson: text('value_json').notNull(),
  updatedAtMs: integer('updated_at_ms').notNull()
})
