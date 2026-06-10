"use client"
import React, { useState } from 'react'

export default function AskLogs({ onResult }: { onResult: (r:any)=>void }) {
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(false)

  async function ask() {
    setLoading(true)
    try {
      const res = await fetch('/api/query', { method: 'POST', body: JSON.stringify({ question: q }), headers: { 'Content-Type': 'application/json' } })
      const data = await res.json()
      onResult(data)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{padding:12,borderLeft:'1px solid #eee'}}>
      <h3>Ask your logs</h3>
      <textarea value={q} onChange={e=>setQ(e.target.value)} rows={3} style={{width:'100%'}} placeholder="e.g. Show me all errors from checkout in the last hour" />
      <button onClick={ask} disabled={loading || !q} style={{marginTop:8}}>{loading ? 'Searching...' : 'Ask'}</button>
    </div>
  )
}
