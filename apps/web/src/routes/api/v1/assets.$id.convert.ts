import { requestConversion } from '@asset-locker/core'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { serviceContext } from '~/server/context'

const body = z.object({ format: z.enum(['gif', 'mp4']) })

export const Route = createFileRoute('/api/v1/assets/$id/convert')({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const ctx = await serviceContext()
        const parsed = body.parse(await request.json())
        await requestConversion(ctx, { assetId: params.id, format: parsed.format })
        return new Response(null, { status: 202 })
      },
    },
  },
})
