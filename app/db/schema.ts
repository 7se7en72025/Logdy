import { pgTable, text, timestamp, jsonb, uuid, varchar } from 'drizzle-orm/pg-core'

export const logs = pgTable('logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  level: varchar('level', { length: 10 }).notNull(),
  message: text('message').notNull(),
  service: varchar('service', { length: 100 }),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})
