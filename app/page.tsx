"use client"

import { useEffect, useMemo, useState } from 'react'

type Log = {
  id: string
  level: 'info' | 'warn' | 'error' | 'debug'
  message: string
  service: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

const LEVEL_STYLES: Record<Log['level'], { badge: string; row: string; dot: string }> = {
  error: { badge: 'bg-rose-500/15 text-rose-200 border-rose-400/20', row: 'hover:bg-rose-500/5', dot: 'bg-rose-400' },
  warn: { badge: 'bg-amber-500/15 text-amber-100 border-amber-300/20', row: 'hover:bg-amber-500/5', dot: 'bg-amber-300' },
  info: { badge: 'bg-sky-500/15 text-sky-100 border-sky-300/20', row: 'hover:bg-sky-500/5', dot: 'bg-sky-300' },
  debug: { badge: 'bg-zinc-500/15 text-zinc-200 border-zinc-400/20', row: 'hover:bg-white/5', dot: 'bg-zinc-400' },
}

const SERVICE_COLORS: Record<string, string> = {
  api: '#f87171',
  auth: '#60a5fa',
  checkout: '#fbbf24',
  db: '#34d399',
  worker: '#c084fc',
  default: '#a1a1aa',
}

export default function Dashboard() {
  const [logs, setLogs] = useState<Log[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [filter, setFilter] = useState<string>('all')
  const [levelFilter, setLevelFilter] = useState<string>('all')
  const [aiQuery, setAiQuery] = useState('')
  const [aiResult, setAiResult] = useState<{ sql: string; count: number } | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [live, setLive] = useState(true)

  useEffect(() => {
    let alive = true

    fetch('/api/logs')
      .then((response) => response.json())
      .then((data) => {
        if (!alive) return
        setLogs(data.logs ?? data ?? [])
      })

    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!live) return

    const stream = new EventSource('/api/logs/stream')
    stream.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.logs) setLogs(data.logs)
      } catch {}
    }

    stream.onerror = () => {
      stream.close()
      setLive(false)
    }

    return () => stream.close()
  }, [live])

  const filtered = logs
    .filter((log) => filter === 'all' || log.service === filter)
    .filter((log) => levelFilter === 'all' || log.level === levelFilter)

  const services = useMemo(() => [...new Set(logs.map((log) => log.service).filter(Boolean))], [logs])

  const counts = {
    error: logs.filter((log) => log.level === 'error').length,
    warn: logs.filter((log) => log.level === 'warn').length,
    info: logs.filter((log) => log.level === 'info').length,
    debug: logs.filter((log) => log.level === 'debug').length,
  }

  const handleAiQuery = async () => {
    if (!aiQuery.trim()) return

    setAiLoading(true)
    setAiResult(null)

    try {
      const response = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: aiQuery }),
      })
      const data = await response.json()

      if (data.results) {
        setAiResult({ sql: data.sql, count: data.results.length ?? data.count ?? 0 })
        setLogs(data.results)
        setLive(false)
      }
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="japanese-shell">
      <div className="relative mx-auto max-w-[1600px]">
        <header className="glass-panel panel-line relative z-10 flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <div className="red-sun" />
            <div>
              <div className="kanji-title text-[10px] tracking-[0.36em] text-rose-200/70">観測 / Kansoku</div>
              <div className="mt-1 flex items-center gap-3">
                <h1 className="text-2xl font-semibold tracking-[0.08em] text-white">logdy</h1>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] uppercase tracking-[0.28em] ${live ? 'border-emerald-400/20 bg-emerald-400/10 text-emerald-200' : 'border-zinc-400/20 bg-zinc-400/10 text-zinc-300'}`}>
                  {live ? 'live' : 'paused'}
                </span>
              </div>
              <p className="mt-2 max-w-2xl text-sm text-zinc-300/80">
                Quiet, sharp observability with realtime logs, AI queries, and a dashboard styled like a midnight Tokyo control room.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">today <span className="text-white">{logs.length.toLocaleString()}</span></span>
            <span className="rounded-full border border-rose-400/15 bg-rose-400/10 px-3 py-2">errors <span className="text-rose-100">{counts.error}</span></span>
            <span className="rounded-full border border-sky-400/15 bg-sky-400/10 px-3 py-2">warn <span className="text-sky-100">{counts.warn}</span></span>
            <button
              onClick={() => {
                setLive(true)
                fetch('/api/logs')
                  .then((response) => response.json())
                  .then((data) => setLogs(data.logs ?? data ?? []))
                setAiResult(null)
              }}
              className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-zinc-100 transition hover:border-rose-300/30 hover:bg-rose-300/10"
            >
              reset
            </button>
          </div>
        </header>

        <section className="mt-4 grid gap-4 lg:grid-cols-[250px_1fr_360px]">
          <aside className="glass-panel flex flex-col gap-5 p-4">
            <div>
              <div className="kanji-title text-[10px] tracking-[0.32em] text-zinc-400">SERVICES</div>
              <div className="mt-3 space-y-2">
                {['all', ...services].map((service) => {
                  const serviceKey = service ?? 'all'

                  return (
                    <button
                      key={serviceKey}
                      onClick={() => setFilter(serviceKey)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-left transition ${
                        filter === serviceKey
                          ? 'border-rose-300/25 bg-rose-300/10 text-white shadow-[0_0_0_1px_rgba(251,113,133,0.08)]'
                          : 'border-white/8 bg-white/3 text-zinc-300 hover:border-white/16 hover:bg-white/6'
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm">
                        {serviceKey !== 'all' && (
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: SERVICE_COLORS[serviceKey] ?? SERVICE_COLORS.default }} />
                        )}
                        <span>{serviceKey}</span>
                      </span>
                      <span className="rounded-full border border-white/8 bg-black/20 px-2 py-0.5 text-[11px] text-zinc-200">
                        {serviceKey === 'all' ? logs.length : logs.filter((log) => log.service === serviceKey).length}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="border-t border-white/8 pt-4">
              <div className="kanji-title text-[10px] tracking-[0.32em] text-zinc-400">LEVEL</div>
              <div className="mt-3 space-y-2">
                {(Object.entries(counts) as [keyof typeof counts, number][]).map(([level, count]) => (
                  <button
                    key={level}
                    onClick={() => setLevelFilter(levelFilter === level ? 'all' : level)}
                    className={`flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-left transition ${
                      levelFilter === level ? 'border-white/18 bg-white/8 text-white' : 'border-white/8 bg-white/3 text-zinc-300 hover:border-white/16 hover:bg-white/6'
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm capitalize">
                      <span className={`h-2.5 w-10 rounded-full ${level === 'error' ? 'bg-rose-400' : level === 'warn' ? 'bg-amber-300' : level === 'info' ? 'bg-sky-300' : 'bg-zinc-500'}`} />
                      {level}
                    </span>
                    <span className="rounded-full border border-white/8 bg-black/20 px-2 py-0.5 text-[11px] text-zinc-200">{count}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
              <div className="kanji-title text-[10px] tracking-[0.32em] text-zinc-400">STATUS</div>
              <div className="mt-4 space-y-3 text-sm text-zinc-300">
                <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 px-3 py-2">
                  <span>stream</span>
                  <span className={live ? 'text-emerald-300' : 'text-zinc-400'}>{live ? 'live' : 'paused'}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 px-3 py-2">
                  <span>query</span>
                  <span className={aiLoading ? 'text-amber-200' : 'text-zinc-200'}>{aiLoading ? 'running' : 'idle'}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-white/4 px-3 py-2">
                  <span>database</span>
                  <span className="text-rose-200">neon</span>
                </div>
              </div>
            </div>
          </aside>

          <main className="glass-panel flex min-h-[760px] min-w-0 flex-col overflow-hidden">
            <div className="panel-line flex flex-col gap-3 border-b border-white/8 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="kanji-title text-[10px] tracking-[0.32em] text-zinc-400">LOG RIVER</div>
                <h2 className="mt-1 text-lg text-white">current signal</h2>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-white/8 bg-black/20 px-3 py-2 text-xs text-zinc-300">
                <span className="text-rose-200">◉</span>
                search / filters / live stream
              </div>
            </div>

            {counts.error > 0 && (
              <div className="border-b border-rose-300/15 bg-rose-300/10 px-4 py-2 text-sm text-rose-100/90">
                {counts.error} errors detected - filter to isolate the edge.
              </div>
            )}

            <div className="grid grid-cols-[94px_66px_92px_1fr] gap-0 border-b border-white/8 bg-black/20 px-4 py-3 text-[10px] uppercase tracking-[0.32em] text-zinc-500">
              <span>time</span>
              <span>level</span>
              <span>service</span>
              <span>message</span>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 px-8 py-16 text-center">
                  <div className="red-sun" />
                  <div>
                    <div className="kanji-title text-[10px] tracking-[0.34em] text-zinc-400">NO SIGNAL</div>
                    <p className="mt-3 max-w-md text-sm text-zinc-300/80">
                      No logs yet. Send a request to the ingest endpoint and the river will fill immediately.
                    </p>
                  </div>
                </div>
              ) : (
                filtered.map((log) => (
                  <div key={log.id}>
                    <button
                      type="button"
                      onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                      className={`grid w-full grid-cols-[94px_66px_92px_1fr] gap-0 border-b border-white/6 px-4 py-3 text-left transition ${LEVEL_STYLES[log.level].row} ${expanded === log.id ? 'bg-white/5' : 'bg-transparent'}`}
                    >
                      <span className="text-[11px] tabular-nums text-zinc-400">
                        {new Date(log.createdAt).toLocaleTimeString('en-US', { hour12: false })}
                      </span>
                      <span>
                        <span className={`inline-flex rounded-full border px-2 py-1 text-[10px] uppercase tracking-[0.24em] ${LEVEL_STYLES[log.level].badge}`}>
                          {log.level}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 text-[11px] text-zinc-300">
                        <span className={`h-2.5 w-2.5 rounded-full ${LEVEL_STYLES[log.level].dot}`} />
                        {log.service ?? '—'}
                      </span>
                      <span className={`truncate text-sm ${log.level === 'error' ? 'text-rose-100' : log.level === 'warn' ? 'text-amber-50' : 'text-zinc-100'}`}>
                        {log.message}
                      </span>
                    </button>

                    {expanded === log.id && log.metadata && (
                      <div className="border-b border-white/6 bg-black/20 px-4 py-3">
                        <pre className="overflow-x-auto rounded-2xl border border-white/8 bg-[#070810] p-4 text-[11px] leading-relaxed text-zinc-300">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </main>

          <aside className="glass-panel flex flex-col gap-4 p-4">
            <div>
              <div className="kanji-title text-[10px] tracking-[0.32em] text-zinc-400">AI QUERY</div>
              <div className="mt-3 rounded-3xl border border-white/8 bg-black/20 p-4">
                <label className="mb-2 block text-sm text-zinc-300">Ask your logs in plain English</label>
                <textarea
                  className="min-h-[140px] w-full resize-none rounded-2xl border border-white/10 bg-[#080912] px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-rose-300/30"
                  placeholder='「checkout の error を last hour で見せて」'
                  value={aiQuery}
                  onChange={(event) => setAiQuery(event.target.value)}
                  onKeyDown={(event) => event.key === 'Enter' && (event.metaKey || event.ctrlKey) && handleAiQuery()}
                />
                <button
                  onClick={handleAiQuery}
                  disabled={aiLoading}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-2xl border border-rose-300/20 bg-rose-400/15 px-4 py-3 text-sm font-medium text-rose-50 transition hover:bg-rose-400/20 disabled:opacity-50"
                >
                  {aiLoading ? 'querying...' : 'run query'}
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
              <div className="kanji-title text-[10px] tracking-[0.32em] text-zinc-400">RESULT</div>
              <div className="mt-3 space-y-3">
                <div className="rounded-2xl border border-white/8 bg-[#080912] p-3 text-sm text-zinc-300">
                  {aiResult ? (
                    <>
                      <div className="text-emerald-200">{aiResult.count} rows</div>
                      <code className="mt-2 block break-words text-[11px] leading-relaxed text-zinc-400">{aiResult.sql}</code>
                    </>
                  ) : (
                    <span className="text-zinc-500">The generated SQL will appear here.</span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs text-zinc-300">
                  <div className="rounded-2xl border border-white/8 bg-white/4 px-3 py-3">
                    <div className="text-rose-200">{counts.error}</div>
                    <div className="mt-1 text-[10px] uppercase tracking-[0.22em] text-zinc-500">error</div>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/4 px-3 py-3">
                    <div className="text-amber-100">{counts.warn}</div>
                    <div className="mt-1 text-[10px] uppercase tracking-[0.22em] text-zinc-500">warn</div>
                  </div>
                  <div className="rounded-2xl border border-white/8 bg-white/4 px-3 py-3">
                    <div className="text-sky-100">{counts.info}</div>
                    <div className="mt-1 text-[10px] uppercase tracking-[0.22em] text-zinc-500">info</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-black/20 p-4">
              <div className="kanji-title text-[10px] tracking-[0.32em] text-zinc-400">GUIDE</div>
              <div className="mt-3 space-y-2 text-sm text-zinc-300">
                <p>• Stream logs live from `/api/logs/stream`.</p>
                <p>• Ask in natural language and let the model produce SQL.</p>
                <p>• Switch between services and levels from the left rail.</p>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </div>
  )
}
