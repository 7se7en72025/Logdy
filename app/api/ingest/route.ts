import { NextResponse } from 'next/server'
import { db } from '../../db'
import { logs } from '../../db/schema'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const level = body.level || 'info'
    const message = body.message || JSON.stringify(body)
    const service = body.service || null
    const metadata = body.metadata || null

    if (!process.env.DATABASE_URL) {
      ;(global as any).__LOGDY_STORE__ = (global as any).__LOGDY_STORE__ || { logs: [] }
      const id = Math.random().toString(36).slice(2, 9)
      ;(global as any).__LOGDY_STORE__.logs.unshift({ id, timestamp: new Date().toISOString(), level, message, meta: metadata })
      ;(global as any).__LOGDY_STORE__.logs = (global as any).__LOGDY_STORE__.logs.slice(0, 100)
      return NextResponse.json({ ok: true, fallback: true })
    }

    await db.insert(logs).values({ level, message, service, metadata })

    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 400 })
  }
}
