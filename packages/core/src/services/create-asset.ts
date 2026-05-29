import { canUploadAsset } from '../access'
import { DuplicateError, ForbiddenError, ValidationError } from '../errors'
import { assetInputSchema } from '../schemas/asset'
import type { Asset, AssetInput } from '../types'
import type { ServiceContext } from './context'

export async function createAsset(ctx: ServiceContext, input: AssetInput): Promise<Asset> {
  if (!canUploadAsset(ctx.userId)) throw new ForbiddenError()

  const parsed = assetInputSchema.safeParse(input)
  if (!parsed.success) throw new ValidationError('invalid asset input', parsed.error.format())

  const existing = await ctx.assets.findByHash(ctx.userId, parsed.data.contentHash)
  if (existing) throw new DuplicateError(parsed.data.contentHash)

  const { asset } = await ctx.assets.insert(ctx.userId, parsed.data)
  await ctx.events?.publish(`user.${ctx.userId}.asset.created`, asset)
  return asset
}
