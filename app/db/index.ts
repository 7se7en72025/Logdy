import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'

const connectionString = process.env.DATABASE_URL ?? ''
if (!connectionString) {
  console.warn('No DATABASE_URL set — falling back to in-memory behavior for demo')
}

const pool = new Pool({ connectionString })
export const pgPool = pool
export const db = drizzle(pool)
