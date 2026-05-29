import type { Asset } from '@asset-locker/core'
import { Card } from '@asset-locker/ui'
import { Link } from '@tanstack/react-router'

const formatDuration = (s: number) => {
  if (s < 60) return `${s.toFixed(1)}s`
  const m = Math.floor(s / 60)
  return `${m}m ${(s - m * 60).toFixed(0)}s`
}

export function AssetTile({ asset }: { asset: Asset }) {
  return (
    <Link to="/asset/$id" params={{ id: asset.id }} className="block group">
      <Card className="overflow-hidden transition group-hover:border-accent">
        <div className="relative aspect-square bg-muted/10">
          {asset.thumbnailUrl ? (
            <img
              src={asset.thumbnailUrl}
              alt={asset.name}
              loading="lazy"
              className="size-full object-contain"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-xs text-muted">
              {asset.width}×{asset.height}
            </div>
          )}
        </div>
        <div className="space-y-1 p-3">
          <p className="truncate text-sm font-medium">{asset.name}</p>
          <p className="text-xs text-muted">
            {asset.width}×{asset.height} · {formatDuration(asset.durationSeconds)}
          </p>
        </div>
      </Card>
    </Link>
  )
}
