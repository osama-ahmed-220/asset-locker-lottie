import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { queryKeys } from './query-keys'

const REALTIME_URL = import.meta.env.VITE_REALTIME_URL ?? 'ws://localhost:3003'

interface AssetEvent {
  routingKey?: string
  type?: string
  asset?: { id: string }
  id?: string
}

export function useAssetEvents(userId: string | null) {
  const queryClient = useQueryClient()
  const socketRef = useRef<WebSocket | null>(null)
  const attempt = useRef(0)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    const connect = () => {
      if (cancelled) return
      const url = `${REALTIME_URL}?userId=${encodeURIComponent(userId)}`
      const ws = new WebSocket(url)
      socketRef.current = ws

      ws.onopen = () => {
        attempt.current = 0
      }

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as AssetEvent
          queryClient.invalidateQueries({ queryKey: queryKeys.assets() })
          if (payload.asset?.id) {
            queryClient.invalidateQueries({ queryKey: queryKeys.asset(payload.asset.id) })
          }
        } catch {
          // ignore
        }
      }

      ws.onclose = () => {
        if (cancelled) return
        attempt.current += 1
        const delay = Math.min(30_000, 500 * 2 ** attempt.current) + Math.random() * 500
        timer = setTimeout(connect, delay)
      }

      ws.onerror = () => ws.close()
    }

    connect()

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      socketRef.current?.close()
    }
  }, [userId, queryClient])
}
