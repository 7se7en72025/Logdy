import { NextResponse } from 'next/server'
import { pgPool } from '../../db'

export async function GET() {
  try {
    if (!process.env.DATABASE_URL) return NextResponse.json({ ok: false, error: 'DATABASE_URL not configured' }, { status: 400 })

    const resCurrent = await pgPool.query(`SELECT COUNT(*)::int AS count FROM logs WHERE level='error' AND created_at > NOW() - INTERVAL '1 hour'`)
    const resPrev = await pgPool.query(`SELECT COUNT(*)::int AS count FROM logs WHERE level='error' AND created_at BETWEEN NOW() - INTERVAL '2 hour' AND NOW() - INTERVAL '1 hour'`)
    const current = Number(resCurrent.rows[0]?.count || 0)
    const prev = Number(resPrev.rows[0]?.count || 0)

    const spike = prev === 0 ? (current > 0 ? Infinity : 0) : current / prev
    const alert = spike >= 3

    return NextResponse.json({ current, prev, spike, alert })
  } catch (err) {
    return NextResponse.json({ ok: false, error: String(err) }, { status: 500 })
  }
}
