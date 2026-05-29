import { createAsset, listAssets } from '@asset-locker/core'
import { createFileRoute } from '@tanstack/react-router'
import { serviceContext } from '~/server/context'

export const Route = createFileRoute('/api/v1/assets')({
  server: {
    handlers: {
      GET: async () => {
        const ctx = await serviceContext()
        const page = await listAssets(ctx, {})
        return Response.json(page)
      },
      POST: async ({ request }) => {
        const ctx = await serviceContext()
        const body = await request.json()
        const asset = await createAsset(ctx, body)
        return Response.json(asset, { status: 201 })
      },
    },
  },
})
