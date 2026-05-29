import {
  assetInputSchema,
  createAsset,
  deleteAsset,
  getAsset,
  listAssets,
} from '@asset-locker/core'
import { NotFoundError } from '@asset-locker/core/errors'
import { assetRepository } from '@asset-locker/db/repository'
import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import { sessionFromHeaders } from '../auth'
import { db } from '../db'

const AssetSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    fileFormat: z.enum(['json', 'lottie']),
    width: z.number(),
    height: z.number(),
    frameRate: z.number(),
    durationSeconds: z.number(),
    layerCount: z.number(),
    byteSize: z.number(),
    contentHash: z.string(),
    thumbnailUrl: z.string().nullable(),
    createdAt: z.string().or(z.date()),
  })
  .openapi('Asset')

const ListResponse = z
  .object({
    items: z.array(AssetSchema),
    nextCursor: z.string().nullable(),
  })
  .openapi('AssetList')

const repo = assetRepository(db)

const ctxFor = async (req: Request) => {
  const session = await sessionFromHeaders(req.headers)
  if (!session) return null
  return { assets: repo, userId: session.user.id }
}

export const assets = new OpenAPIHono()

assets.openapi(
  createRoute({
    method: 'get',
    path: '/',
    summary: 'list assets',
    request: {
      query: z.object({
        limit: z.coerce.number().optional(),
        cursor: z.string().optional(),
      }),
    },
    responses: {
      200: { description: 'ok', content: { 'application/json': { schema: ListResponse } } },
      401: { description: 'unauthorized' },
    },
  }),
  async (c) => {
    const ctx = await ctxFor(c.req.raw)
    if (!ctx) return c.text('unauthorized', 401)
    const result = await listAssets(ctx, {
      limit: c.req.valid('query').limit,
      cursor: c.req.valid('query').cursor,
    })
    return c.json(result)
  },
)

assets.openapi(
  createRoute({
    method: 'post',
    path: '/',
    summary: 'create asset',
    request: {
      body: { content: { 'application/json': { schema: assetInputSchema as never } } },
    },
    responses: {
      201: { description: 'created', content: { 'application/json': { schema: AssetSchema } } },
      401: { description: 'unauthorized' },
    },
  }),
  async (c) => {
    const ctx = await ctxFor(c.req.raw)
    if (!ctx) return c.text('unauthorized', 401)
    const body = await c.req.json()
    const asset = await createAsset(ctx, body)
    return c.json(asset, 201)
  },
)

assets.openapi(
  createRoute({
    method: 'get',
    path: '/{id}',
    summary: 'get asset',
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: {
      200: { description: 'ok', content: { 'application/json': { schema: AssetSchema } } },
      401: { description: 'unauthorized' },
      404: { description: 'not found' },
    },
  }),
  async (c) => {
    const ctx = await ctxFor(c.req.raw)
    if (!ctx) return c.text('unauthorized', 401)
    try {
      return c.json(await getAsset(ctx, c.req.valid('param').id))
    } catch (err) {
      if (err instanceof NotFoundError) return c.text('not found', 404)
      throw err
    }
  },
)

assets.openapi(
  createRoute({
    method: 'delete',
    path: '/{id}',
    summary: 'delete asset',
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: {
      204: { description: 'deleted' },
      401: { description: 'unauthorized' },
    },
  }),
  async (c) => {
    const ctx = await ctxFor(c.req.raw)
    if (!ctx) return c.text('unauthorized', 401)
    await deleteAsset(ctx, c.req.valid('param').id)
    return c.body(null, 204)
  },
)
