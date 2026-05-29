import { deleteAsset, getAsset, listAssets, requestConversion } from '@asset-locker/core'
import { assetRepository } from '@asset-locker/db/repository'
import SchemaBuilder from '@pothos/core'
import { GraphQLError } from 'graphql'
import { db } from './db'

interface Context {
  userId: string | null
}

const builder = new SchemaBuilder<{ Context: Context }>({})

const AssetType = builder.objectRef<Awaited<ReturnType<typeof getAsset>>>('Asset').implement({
  fields: (t) => ({
    id: t.exposeString('id'),
    name: t.exposeString('name'),
    fileFormat: t.exposeString('fileFormat'),
    width: t.exposeInt('width'),
    height: t.exposeInt('height'),
    frameRate: t.exposeFloat('frameRate'),
    durationSeconds: t.exposeFloat('durationSeconds'),
    layerCount: t.exposeInt('layerCount'),
    byteSize: t.exposeFloat('byteSize'),
    contentHash: t.exposeString('contentHash'),
    thumbnailUrl: t.exposeString('thumbnailUrl', { nullable: true }),
    createdAt: t.string({ resolve: (a) => a.createdAt.toISOString() }),
  }),
})

const PaginatedAssets = builder
  .objectRef<{ items: Awaited<ReturnType<typeof getAsset>>[]; nextCursor: string | null }>(
    'PaginatedAssets',
  )
  .implement({
    fields: (t) => ({
      items: t.field({ type: [AssetType], resolve: (p) => p.items }),
      nextCursor: t.string({ nullable: true, resolve: (p) => p.nextCursor }),
    }),
  })

const buildCtx = (ctx: Context) => {
  if (!ctx.userId) {
    throw new GraphQLError('unauthorized', { extensions: { code: 'UNAUTHENTICATED' } })
  }
  return {
    assets: assetRepository(db),
    events: undefined,
    conversions: undefined,
    userId: ctx.userId,
  }
}

builder.queryType({
  fields: (t) => ({
    asset: t.field({
      type: AssetType,
      args: { id: t.arg.string({ required: true }) },
      resolve: (_, args, ctx) => getAsset(buildCtx(ctx), args.id),
    }),
    assets: t.field({
      type: PaginatedAssets,
      args: {
        limit: t.arg.int({ required: false }),
        cursor: t.arg.string({ required: false }),
      },
      resolve: (_, args, ctx) =>
        listAssets(buildCtx(ctx), { limit: args.limit ?? undefined, cursor: args.cursor ?? null }),
    }),
  }),
})

builder.mutationType({
  fields: (t) => ({
    deleteAsset: t.field({
      type: 'Boolean',
      args: { id: t.arg.string({ required: true }) },
      resolve: async (_, args, ctx) => {
        await deleteAsset(buildCtx(ctx), args.id)
        return true
      },
    }),
    requestConversion: t.field({
      type: 'Boolean',
      args: {
        assetId: t.arg.string({ required: true }),
        format: t.arg.string({ required: true }),
      },
      resolve: async (_, args, ctx) => {
        await requestConversion(buildCtx(ctx), {
          assetId: args.assetId,
          format: args.format as 'gif' | 'mp4',
        })
        return true
      },
    }),
  }),
})

export const schema = builder.toSchema()
