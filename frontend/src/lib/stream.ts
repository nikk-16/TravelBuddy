'use client'
import { useEffect, useRef, useCallback } from 'react'
import type { SseEvent } from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

export function useAgentStream(
  sessionId: string | null,
  onEvent: (event: SseEvent) => void,
  onComplete: () => void,
  onError: (err: string) => void
) {
  const esRef = useRef<EventSource | null>(null)

  const connect = useCallback(() => {
    if (!sessionId) return

    // EventSource cannot send custom headers — pass JWT as query param for SSE auth
    const token = typeof window !== 'undefined' ? localStorage.getItem('tb_token') : null
    const params = new URLSearchParams({ ...(token ? { token } : {}) })
    const url = `${API_URL}/api/v1/stream/${sessionId}?${params.toString()}`

    const es = new EventSource(url)
    esRef.current = es

    es.onmessage = (e) => {
      try {
        const parsed: SseEvent = JSON.parse(e.data)
        onEvent(parsed)
        if (parsed.event === 'PLANNING_COMPLETE') {
          onComplete()
          es.close()
        }
      } catch {
        // ignore parse errors on keep-alive pings
      }
    }

    es.addEventListener('AGENT_COMPLETE', (e: MessageEvent) => {
      try { onEvent(JSON.parse(e.data)) } catch { /**/ }
    })
    es.addEventListener('PLANNING_COMPLETE', (e: MessageEvent) => {
      try {
        onEvent(JSON.parse(e.data))
        onComplete()
        es.close()
      } catch { /**/ }
    })
    es.addEventListener('PLANNING_ERROR', (e: MessageEvent) => {
      try {
        const parsed: SseEvent = JSON.parse(e.data)
        onError(parsed.message || 'Planning failed')
        es.close()
      } catch { /**/ }
    })

    es.onerror = () => {
      onError('Connection error. Please try again.')
      es.close()
    }
  }, [sessionId, onEvent, onComplete, onError])

  useEffect(() => {
    connect()
    return () => esRef.current?.close()
  }, [connect])
}
