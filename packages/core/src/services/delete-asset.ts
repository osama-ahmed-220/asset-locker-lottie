import { canDeleteAsset } from '../access'
import { ForbiddenError, NotFoundError } from '../errors'
import type { ServiceContext } from './context'

export async function deleteAsset(ctx: ServiceContext, id: string): Promise<void> {
  const asset = await ctx.assets.findById(id)
  if (!asset) throw new NotFoundError('asset', id)
  if (!canDeleteAsset(asset, ctx.userId)) throw new ForbiddenError()
  await ctx.assets.remove(id)
  await ctx.events?.publish(`user.${ctx.userId}.asset.deleted`, { id })
}
