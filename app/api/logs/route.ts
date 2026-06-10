import { NextResponse } from 'next/server'
import { db } from '../../db'
import { logs } from '../../db/schema'
import { desc } from 'drizzle-orm'

export async function GET() {
  if (!process.env.DATABASE_URL) {
    ;(global as any).__LOGDY_STORE__ = (global as any).__LOGDY_STORE__ || { logs: [] }
    return NextResponse.json({ logs: (global as any).__LOGDY_STORE__.logs || [] })
  }

  const rows = await db.select().from(logs).orderBy(desc(logs.createdAt)).limit(100)
  return NextResponse.json({ logs: rows })
}
