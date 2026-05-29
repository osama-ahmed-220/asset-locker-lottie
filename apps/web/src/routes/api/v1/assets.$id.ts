import { deleteAsset, getAsset } from '@asset-locker/core'
import { NotFoundError } from '@asset-locker/core/errors'
import { createFileRoute } from '@tanstack/react-router'
import { serviceContext } from '~/server/context'

export const Route = createFileRoute('/api/v1/assets/$id')({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const ctx = await serviceContext()
        try {
          const asset = await getAsset(ctx, params.id)
          return Response.json(asset)
        } catch (err) {
          if (err instanceof NotFoundError) return new Response('not found', { status: 404 })
          throw err
        }
      },
      DELETE: async ({ params }) => {
        const ctx = await serviceContext()
        await deleteAsset(ctx, params.id)
        return new Response(null, { status: 204 })
      },
    },
  },
})
