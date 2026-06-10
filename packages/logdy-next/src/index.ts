export function createLogdyHandler(opts: { endpoint: string, token?: string }) {
  async function POST(req: Request) {
    const body = await req.json()
    const res = await fetch(opts.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}) },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    return new Response(JSON.stringify(data), { status: res.status, headers: { 'Content-Type': 'application/json' } })
  }

  return { POST }
}

export const log = {
  async info(message: string, metadata?: any) { return send('info', message, metadata) },
  async warn(message: string, metadata?: any) { return send('warn', message, metadata) },
  async error(message: string, metadata?: any) { return send('error', message, metadata) },
}

async function send(level: string, message: string, metadata?: any) {
  // expects LOGDY_ENDPOINT and optional LOGDY_TOKEN in environment
  const endpoint = process.env.LOGDY_ENDPOINT || '/api/ingest'
  const token = process.env.LOGDY_TOKEN
  await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ level, message, metadata }) })
}
