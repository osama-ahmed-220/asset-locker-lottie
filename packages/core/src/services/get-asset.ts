import { canViewAsset } from '../access'
import { ForbiddenError, NotFoundError } from '../errors'
import type { Asset } from '../types'
import type { ServiceContext } from './context'

export async function getAsset(ctx: ServiceContext, id: string): Promise<Asset> {
  const asset = await ctx.assets.findById(id)
  if (!asset) throw new NotFoundError('asset', id)
  if (!canViewAsset(asset, ctx.userId)) throw new ForbiddenError()
  return asset
}
