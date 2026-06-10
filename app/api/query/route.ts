import { generateText } from 'ai'
import { openai } from '@ai-sdk/openai'
import { sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '../../db'
import { logs } from '../../db/schema'
import { desc } from 'drizzle-orm'

type QueryRequest = { question?: string }

function normalizeSql(rawSql: string) {
  return rawSql.replace(/```sql|```/gi, '').trim().replace(/;$/, '')
}

function fallbackSql(question: string) {
  const safe = question.replace(/'/g, "''")
  return `SELECT * FROM logs WHERE message ILIKE '%${safe}%' ORDER BY created_at DESC LIMIT 100`
}

export async function POST(request: Request) {
  try {
    const { question } = (await request.json()) as QueryRequest
    const trimmedQuestion = question?.trim()

    if (!trimmedQuestion) {
      return NextResponse.json({ error: 'question is required' }, { status: 400 })
    }

    if (!process.env.OPENAI_API_KEY) {
      const sqlText = fallbackSql(trimmedQuestion)
      const rows = await db.select().from(logs).orderBy(desc(logs.createdAt)).limit(5)
      return NextResponse.json({ sql: sqlText, results: rows, note: 'OPENAI_API_KEY not configured — returning fallback SQL and sample rows.' })
    }

    const { text: rawSql } = await generateText({
      model: openai('gpt-4o-mini'),
      system: `You are a PostgreSQL expert. Convert the user's natural language question into a valid PostgreSQL SELECT query for a table called "logs" with these columns:
- id (uuid)
- level (varchar: 'info' | 'warn' | 'error' | 'debug')
- message (text)
- service (varchar, nullable)
- metadata (jsonb, nullable)
- created_at (timestamp with timezone, default now())

Rules:
- Return ONLY the SQL query, no explanation, no markdown, no backticks.
- Always include ORDER BY created_at DESC.
- Always add LIMIT 100.
- For time ranges like "last hour" use: created_at > NOW() - INTERVAL '1 hour'
- For time ranges like "today" use: created_at > NOW() - INTERVAL '24 hours'`,
      prompt: trimmedQuestion,
    })

    const safeSql = normalizeSql(rawSql)

    if (!/^\s*select\s+/i.test(safeSql)) {
      return NextResponse.json({ error: 'Generated SQL is not a SELECT statement', sql: safeSql }, { status: 400 })
    }

    const result = await db.execute(sql.raw(safeSql))
    const rows = (result as { rows?: unknown[] }).rows ?? []
    return NextResponse.json({ sql: safeSql, results: rows, count: rows.length })
  } catch (error) {
    return NextResponse.json({ ok: false, error: String(error) }, { status: 400 })
  }
}
