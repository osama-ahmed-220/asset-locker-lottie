import type { JsonValue } from '@asset-locker/core'
import { and, desc, eq, lt, sql } from 'drizzle-orm'
import type { Database } from './index'
import { assets } from './schema'

export interface AssetRow {
  id: string
  userId: string
  name: string
  fileFormat: 'json' | 'lottie'
  width: number
  height: number
  frameRate: number
  durationSeconds: number
  layerCount: number
  byteSize: number
  contentHash: string
  rawJson: JsonValue
  thumbnail: Uint8Array | null
  createdAt: Date
}

export interface AssetInputRow {
  name: string
  fileFormat: 'json' | 'lottie'
  width: number
  height: number
  frameRate: number
  durationSeconds: number
  layerCount: number
  byteSize: number
  contentHash: string
  rawJson: JsonValue
  thumbnail?: Uint8Array | null
}

const toApiShape = (row: AssetRow) => ({
  id: row.id,
  userId: row.userId,
  name: row.name,
  fileFormat: row.fileFormat,
  width: row.width,
  height: row.height,
  frameRate: row.frameRate,
  durationSeconds: row.durationSeconds,
  layerCount: row.layerCount,
  byteSize: row.byteSize,
  contentHash: row.contentHash,
  rawJson: row.rawJson,
  thumbnailUrl: row.thumbnail ? `/api/v1/assets/${row.id}/thumbnail` : null,
  createdAt: row.createdAt,
})

export function assetRepository(db: Database) {
  return {
    async insert(userId: string, input: AssetInputRow) {
      const [row] = await db
        .insert(assets)
        .values({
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
          thumbnail: input.thumbnail ?? null,
        })
        .returning()
      if (!row) throw new Error('insert failed')
      return { asset: toApiShape(row as AssetRow), thumbnail: row.thumbnail }
    },

    async findById(id: string) {
      const [row] = await db.select().from(assets).where(eq(assets.id, id)).limit(1)
      return row ? toApiShape(row as AssetRow) : null
    },

    async findByHash(userId: string, hash: string) {
      const [row] = await db
        .select()
        .from(assets)
        .where(and(eq(assets.userId, userId), eq(assets.contentHash, hash)))
        .limit(1)
      return row ? toApiShape(row as AssetRow) : null
    },

    async list(userId: string, args: { limit?: number; cursor?: string | null }) {
      const limit = args.limit ?? 24
      const cursorRow = args.cursor
        ? await db.select().from(assets).where(eq(assets.id, args.cursor)).limit(1)
        : []
      const cursorDate = cursorRow[0]?.createdAt

      const where = cursorDate
        ? and(eq(assets.userId, userId), lt(assets.createdAt, cursorDate))
        : eq(assets.userId, userId)

      const rows = await db
        .select()
        .from(assets)
        .where(where)
        .orderBy(desc(assets.createdAt))
        .limit(limit + 1)

      const items = rows.slice(0, limit).map((r) => toApiShape(r as AssetRow))
      const nextCursor = rows.length > limit ? (items[items.length - 1]?.id ?? null) : null
      return { items, nextCursor }
    },

    async remove(id: string) {
      await db.delete(assets).where(eq(assets.id, id))
    },

    async loadThumbnail(id: string): Promise<Uint8Array | null> {
      const [row] = await db
        .select({ thumbnail: assets.thumbnail })
        .from(assets)
        .where(eq(assets.id, id))
        .limit(1)
      return row?.thumbnail ?? null
    },

    async countByUser(userId: string) {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(assets)
        .where(eq(assets.userId, userId))
      return row?.count ?? 0
    },
  }
}

export type AssetRepository = ReturnType<typeof assetRepository>
