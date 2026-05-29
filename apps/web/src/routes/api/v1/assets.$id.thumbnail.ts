import { assetRepository } from '@asset-locker/db/repository'
import { createFileRoute } from '@tanstack/react-router'
import { db } from '~/server/db'

const repo = assetRepository(db)

export const Route = createFileRoute('/api/v1/assets/$id/thumbnail')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const bytes = await repo.loadThumbnail(params.id)
        if (!bytes) return new Response(null, { status: 404 })
        return new Response(bytes as BodyInit, {
          headers: {
            'content-type': 'image/png',
            'cache-control': 'public, max-age=86400, immutable',
          },
        })
      },
    },
  },
})
