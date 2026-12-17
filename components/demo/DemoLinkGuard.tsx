'use client'

import { useState } from 'react'

// The demo reuses the real dashboard widgets, whose links point at signed-in pages (/tasks/…, /subsystems/…).
// Following one would land a visitor on the login screen, so every link that leaves /demo is stopped here and a short
// note says why instead.
export default function DemoLinkGuard({ children }: { children: React.ReactNode }) {
  const [note, setNote] = useState(false)

  function onClickCapture(e: React.MouseEvent<HTMLDivElement>) {
    const a = (e.target as HTMLElement).closest('a')
    if (!a) return
    const href = a.getAttribute('href') ?? ''
    if (href === '/demo' || href.startsWith('/demo/') || href.startsWith('#')) return
    e.preventDefault()
    e.stopPropagation()
    setNote(true)
    window.setTimeout(() => setNote(false), 2500)
  }

  return (
    <div onClickCapture={onClickCapture} className="contents">
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-border bg-surface-raised px-4 py-2 text-xs text-text-primary shadow-panel transition-opacity ${note ? 'opacity-100' : 'opacity-0'}`}
      >
        {note ? 'This is a demo with sample data, so links to other pages are turned off.' : ''}
      </div>
    </div>
  )
}
