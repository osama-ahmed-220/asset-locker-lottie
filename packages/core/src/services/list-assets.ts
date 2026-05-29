import { listArgsSchema } from '../schemas/asset'
import type { ListAssetsArgs, PaginatedAssets } from '../types'
import type { ServiceContext } from './context'

export async function listAssets(
  ctx: ServiceContext,
  args: ListAssetsArgs = {},
): Promise<PaginatedAssets> {
  const parsed = listArgsSchema.parse(args)
  return ctx.assets.list(ctx.userId, parsed)
}
