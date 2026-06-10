"use client"

import { useEffect, useMemo, useRef, useState } from 'react'

type Log = {
  id: string
  level: 'info' | 'warn' | 'error' | 'debug'
  message: string
  service: string | null
  metadata: Record<string, unknown> | null
  createdAt: string
}

const LEVEL_STYLES: Record<Log['level'], { badge: string; row: string }> = {
  error: { badge: 'bg-red-950 text-red-400 border border-red-900', row: 'hover:bg-red-950/20' },
  warn: { badge: 'bg-amber-950 text-amber-400 border border-amber-900', row: 'hover:bg-amber-950/20' },
  info: { badge: 'bg-blue-950 text-blue-400 border border-blue-900', row: '' },
  debug: { badge: 'bg-zinc-900 text-zinc-500 border border-zinc-800', row: '' },
}

const SVC_COLORS: Record<string, string> = {
  api: '#4D9FE8',
  auth: '#00E87A',
  checkout: '#E8A020',
  db: '#9070E8',
  worker: '#E87070',
  default: '#5A5A9A',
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
  const bottomRef = useRef<HTMLDivElement>(null)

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
    <div className="min-h-screen bg-[#0A0A10] text-zinc-200 font-mono flex flex-col">
      <header className="bg-[#09090F] border-b border-zinc-800/60 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-2 h-2 rounded-full ${live ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-zinc-600'} transition-all`}
            style={live ? { animation: 'pulse 1.8s ease-in-out infinite' } : {}}
          />
          <span className="text-sm font-medium text-white tracking-wide">logdy</span>
          <span className="text-xs text-zinc-600 ml-1">{live ? 'live' : 'paused'}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span className="bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1">
            today <span className="text-white font-medium">{logs.length.toLocaleString()}</span>
          </span>
          <span className="bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1">
            errors <span className="text-red-400 font-medium">{counts.error}</span>
          </span>
          <button
            onClick={() => {
              setLive(true)
              fetch('/api/logs')
                .then((response) => response.json())
                .then((data) => setLogs(data.logs ?? data ?? []))
              setAiResult(null)
            }}
            className="bg-zinc-900 border border-zinc-800 rounded px-2.5 py-1 hover:border-zinc-600 transition-colors"
          >
            ↺ reset
          </button>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="w-44 flex-shrink-0 border-r border-zinc-800/60 bg-[#09090F] py-3 flex flex-col gap-0">
          <p className="px-3 text-[10px] text-zinc-600 uppercase tracking-widest mb-1.5">Services</p>
          {['all', ...services].map((service) => {
            const serviceKey = service ?? 'all'

            return (
              <button
                key={serviceKey}
                onClick={() => setFilter(serviceKey)}
                className={`px-3 py-1.5 text-xs text-left flex justify-between items-center border-l-2 transition-all ${
                  filter === serviceKey
                    ? 'border-emerald-400 text-white bg-zinc-900/60'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/30'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  {serviceKey !== 'all' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ background: SVC_COLORS[String(serviceKey)] ?? SVC_COLORS.default }}
                    />
                  )}
                  {serviceKey}
                </span>
                <span className="text-zinc-700 text-[10px]">
                  {serviceKey === 'all' ? logs.length : logs.filter((log) => log.service === serviceKey).length}
                </span>
              </button>
            )
          })}

          <div className="border-t border-zinc-800/60 mt-3 pt-3">
            <p className="px-3 text-[10px] text-zinc-600 uppercase tracking-widest mb-1.5">Level</p>
            {(Object.entries(counts) as [keyof typeof counts, number][]).map(([level, count]) => (
              <button
                key={level}
                onClick={() => setLevelFilter(levelFilter === level ? 'all' : level)}
                className={`px-3 py-1.5 text-xs text-left flex justify-between items-center w-full transition-all ${
                  levelFilter === level ? 'text-white bg-zinc-900/60' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className={`h-1.5 rounded-sm ${level === 'error' ? 'w-7 bg-red-500' : level === 'warn' ? 'w-5 bg-amber-500' : level === 'info' ? 'w-14 bg-blue-500' : 'w-3 bg-zinc-600'}`} />
                  {level}
                </span>
                <span className="text-zinc-700 text-[10px]">{count}</span>
              </button>
            ))}
          </div>
        </aside>

        <main className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="bg-[#0C0C14] border-b border-zinc-800/60 px-3 py-2 flex items-center gap-2">
            <div className="flex-1 bg-zinc-900 border border-zinc-800 rounded-md px-3 py-1.5 flex items-center gap-2 text-xs text-zinc-600">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              Search logs...
            </div>
            <select
              className="bg-zinc-900 border border-zinc-800 rounded-md px-2 py-1.5 text-xs text-zinc-400 outline-none"
              value={levelFilter}
              onChange={(event) => setLevelFilter(event.target.value)}
            >
              <option value="all">All levels</option>
              <option value="error">Error</option>
              <option value="warn">Warn</option>
              <option value="info">Info</option>
              <option value="debug">Debug</option>
            </select>
          </div>

          {counts.error > 0 && (
            <div className="bg-red-950/20 border-b border-red-900/30 px-3 py-1.5 flex items-center gap-2 text-xs text-red-400/80">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
              {counts.error} errors detected -{' '}
              <button className="underline underline-offset-2" onClick={() => setLevelFilter('error')}>
                filter to errors
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            <div
              className="grid text-[10px] text-zinc-600 uppercase tracking-wider px-3 py-1.5 border-b border-zinc-800/40"
              style={{ gridTemplateColumns: '90px 52px 88px 1fr' }}
            >
              <span>Time</span>
              <span>Level</span>
              <span>Service</span>
              <span>Message</span>
            </div>

            {filtered.length === 0 && (
              <div className="text-center text-zinc-600 text-xs py-16">
                No logs yet -{' '}
                <a href="/api/ingest" className="text-blue-500 underline">
                  ingest your first log
                </a>
              </div>
            )}

            {filtered.map((log) => (
              <div key={log.id}>
                <div
                  className={`grid px-3 py-1.5 border-b border-zinc-800/30 cursor-pointer text-xs transition-colors ${LEVEL_STYLES[log.level]?.row ?? ''} ${expanded === log.id ? 'bg-zinc-900/40' : 'hover:bg-zinc-900/20'}`}
                  style={{ gridTemplateColumns: '90px 52px 88px 1fr' }}
                  onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                >
                  <span className="text-zinc-600 text-[11px] tabular-nums">
                    {new Date(log.createdAt).toLocaleTimeString('en-US', { hour12: false })}
                  </span>
                  <span>
                    <span className={`text-[10px] font-medium px-1 py-0.5 rounded ${LEVEL_STYLES[log.level]?.badge ?? ''}`}>{log.level}</span>
                  </span>
                  <span className="text-zinc-500 text-[11px] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: SVC_COLORS[log.service ?? ''] ?? SVC_COLORS.default }} />
                    {log.service ?? '—'}
                  </span>
                  <span className={`truncate ${log.level === 'error' ? 'text-red-300' : log.level === 'warn' ? 'text-amber-300' : 'text-zinc-300'}`}>
                    {log.message}
                  </span>
                </div>

                {expanded === log.id && log.metadata && (
                  <div className="px-3 pb-3 pt-2 bg-zinc-900/30 border-b border-zinc-800/40">
                    <pre className="text-[11px] text-zinc-400 bg-zinc-950 border border-zinc-800 rounded-md p-3 overflow-x-auto leading-relaxed">
                      {JSON.stringify(log.metadata, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-zinc-800/60 bg-[#0C0C14] px-3 py-2.5">
            {aiResult && (
              <div className="text-[11px] text-zinc-500 mb-2 flex items-center gap-2">
                <span className="text-emerald-500">✓</span>
                <code className="text-zinc-600 text-[10px]">{aiResult.sql.slice(0, 80)}...</code>
                <span className="text-zinc-600">→ {aiResult.count} results</span>
                <button
                  onClick={() => {
                    setLive(true)
                    setAiResult(null)
                    fetch('/api/logs')
                      .then((response) => response.json())
                      .then((data) => setLogs(data.logs ?? data ?? []))
                  }}
                  className="ml-auto text-zinc-600 hover:text-zinc-400 underline underline-offset-2"
                >
                  clear
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0">
                <span className="text-[11px]">✦</span>
              </div>
              <input
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded-md px-3 py-1.5 text-xs text-zinc-300 placeholder:text-zinc-600 outline-none focus:border-zinc-600 transition-colors font-mono"
                placeholder='Ask your logs... e.g. "show all errors from checkout in the last hour"'
                value={aiQuery}
                onChange={(event) => setAiQuery(event.target.value)}
                onKeyDown={(event) => event.key === 'Enter' && handleAiQuery()}
              />
              <button
                onClick={handleAiQuery}
                disabled={aiLoading}
                className="bg-zinc-900 border border-zinc-800 hover:border-zinc-600 rounded-md px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                {aiLoading ? '...' : '↵ query'}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
