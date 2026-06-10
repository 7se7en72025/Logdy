"use client"
import React from 'react'

export default function Sparkline({ values = [] }: { values?: number[] }) {
  const max = Math.max(...values, 1)
  return (
    <svg width="120" height="30">
      {values.map((v,i)=> (
        <rect key={i} x={i*6} y={30 - (v/max)*26} width={4} height={(v/max)*26} fill="#3B82F6" />
      ))}
    </svg>
  )
}
