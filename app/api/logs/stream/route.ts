import { db } from '../../../db'
import { logs } from '../../../db/schema'
import { desc } from 'drizzle-orm'

const encoder = new TextEncoder()

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  if (!process.env.DATABASE_URL) {
    return new Response('SSE not available without DATABASE_URL', { status: 400 })
  }

  let lastId: string | null = null

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: any) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))

      const interval = setInterval(async () => {
        try {
          const rows = await db.select().from(logs).orderBy(desc(logs.createdAt)).limit(50)
          if (rows.length && rows[0].id !== lastId) {
            lastId = rows[0].id
            send({ logs: rows })
          }
        } catch (e) {
          send({ error: String(e) })
        }
      }, 1000)

      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ hello: 'logdy' })}\n\n`))

      return () => clearInterval(interval)
    },
    cancel() {},
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
