"use client"
import React from 'react'

export default function LogTable({ logs }: { logs: any[] }) {
  return (
    <div style={{overflow:'auto'}}>
      <table style={{width:'100%',borderCollapse:'collapse'}}>
        <thead>
          <tr>
            <th style={{textAlign:'left',borderBottom:'1px solid #ddd'}}>Time</th>
            <th style={{textAlign:'left',borderBottom:'1px solid #ddd'}}>Level</th>
            <th style={{textAlign:'left',borderBottom:'1px solid #ddd'}}>Service</th>
            <th style={{textAlign:'left',borderBottom:'1px solid #ddd'}}>Message</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((l:any) => (
            <tr key={l.id}>
              <td style={{padding:'8px 0'}}>{new Date(l.created_at || l.timestamp).toLocaleString()}</td>
              <td style={{padding:'8px 0'}}>{l.level}</td>
              <td style={{padding:'8px 0'}}>{l.service || '-'}</td>
              <td style={{padding:'8px 0'}}>{l.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
