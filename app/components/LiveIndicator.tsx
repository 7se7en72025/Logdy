"use client"
import React from 'react'

export default function LiveIndicator({ active = true }: { active?: boolean }) {
  return (
    <div style={{display:'inline-flex',alignItems:'center',gap:8}}>
      <span style={{width:10,height:10,borderRadius:10,background: active ? '#00FF88' : '#666',display:'inline-block',boxShadow: active ? '0 0 8px #00FF88' : 'none'}} />
      <span style={{fontSize:12,color:'#666'}}>{active ? 'Live' : 'Offline'}</span>
    </div>
  )
}
