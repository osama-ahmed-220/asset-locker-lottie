import { z } from 'zod'
import { ValidationError } from '../errors'
import type { ServiceContext } from './context'
import { getAsset } from './get-asset'

const formatSchema = z.enum(['gif', 'mp4'])

export async function requestConversion(
  ctx: ServiceContext,
  args: { assetId: string; format: 'gif' | 'mp4' },
) {
  const format = formatSchema.safeParse(args.format)
  if (!format.success) throw new ValidationError('invalid format')

  const asset = await getAsset(ctx, args.assetId)
  if (!ctx.conversions) throw new ValidationError('conversion queue not configured')
  await ctx.conversions.enqueue({ assetId: asset.id, format: format.data })
}
