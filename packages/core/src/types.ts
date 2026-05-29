import type { z } from 'zod'
import type { assetInputSchema, assetSchema, lottieMetadataSchema } from './schemas'

export type LottieMetadata = z.infer<typeof lottieMetadataSchema>
export type AssetInput = z.infer<typeof assetInputSchema>
export type Asset = z.infer<typeof assetSchema>

export interface ListAssetsArgs {
  limit?: number
  cursor?: string | null
}

export interface PaginatedAssets {
  items: Asset[]
  nextCursor: string | null
}
