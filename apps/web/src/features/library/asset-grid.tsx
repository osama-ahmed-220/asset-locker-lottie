import type { Asset } from '@asset-locker/core'
import { useEffect, useMemo, useRef } from 'react'
import { AssetTile } from './asset-tile'

interface Props {
  items: Asset[]
  query: string
  onLoadMore?: () => void
  hasMore?: boolean
}

export function AssetGrid({ items, query, onLoadMore, hasMore }: Props) {
  const sentinelRef = useRef<HTMLDivElement>(null)

  const filtered = useMemo(() => {
    if (!query.trim()) return items
    const q = query.trim().toLowerCase()
    return items.filter((a) => a.name.toLowerCase().includes(q))
  }, [items, query])

  useEffect(() => {
    const node = sentinelRef.current
    if (!node || !hasMore || !onLoadMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) onLoadMore()
      },
      { rootMargin: '400px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasMore, onLoadMore])

  if (filtered.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-12 text-center text-sm text-muted">
        {query.trim() ? `no assets match "${query}"` : 'no assets yet — upload one above'}
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {filtered.map((asset) => (
          <AssetTile key={asset.id} asset={asset} />
        ))}
      </div>
      {hasMore ? <div ref={sentinelRef} className="h-10" /> : null}
    </div>
  )
}
