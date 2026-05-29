import type { AssetRepository } from '../src/services/context'
import type { Asset, AssetInput, ListAssetsArgs, PaginatedAssets } from '../src/types'

export function memoryRepo(initial: Asset[] = []): AssetRepository & { items: Asset[] } {
  const items = [...initial]
  return {
    items,
    async insert(userId, input: AssetInput) {
      const asset: Asset = {
        id: `id-${items.length + 1}`,
        userId,
        name: input.name,
        fileFormat: input.fileFormat,
        width: input.width,
        height: input.height,
        frameRate: input.frameRate,
        durationSeconds: input.durationSeconds,
        layerCount: input.layerCount,
        byteSize: input.byteSize,
        contentHash: input.contentHash,
        rawJson: input.rawJson,
        thumbnailUrl: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
      }
      items.unshift(asset)
      return { asset, thumbnail: input.thumbnail ?? null }
    },
    async findById(id) {
      return items.find((a) => a.id === id) ?? null
    },
    async list(userId, { limit = 24, cursor }: ListAssetsArgs): Promise<PaginatedAssets> {
      const own = items.filter((a) => a.userId === userId)
      const start = cursor ? own.findIndex((a) => a.id === cursor) + 1 : 0
      const page = own.slice(start, start + limit)
      const next = page.length === limit ? (page[page.length - 1]?.id ?? null) : null
      return { items: page, nextCursor: next }
    },
    async remove(id) {
      const i = items.findIndex((a) => a.id === id)
      if (i >= 0) items.splice(i, 1)
    },
    async findByHash(userId, hash) {
      return items.find((a) => a.userId === userId && a.contentHash === hash) ?? null
    },
  }
}
