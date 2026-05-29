import type { Asset, AssetInput, ListAssetsArgs, PaginatedAssets } from '../types'

export interface AssetRepository {
  insert: (
    userId: string,
    input: AssetInput,
  ) => Promise<{ asset: Asset; thumbnail: Uint8Array | null }>
  findById: (id: string) => Promise<Asset | null>
  list: (userId: string, args: ListAssetsArgs) => Promise<PaginatedAssets>
  remove: (id: string) => Promise<void>
  findByHash: (userId: string, hash: string) => Promise<Asset | null>
}

export interface EventBus {
  publish: (key: string, payload: unknown) => Promise<void>
}

export interface ConversionQueue {
  enqueue: (job: { assetId: string; format: 'gif' | 'mp4' }) => Promise<void>
}

export interface ServiceContext {
  assets: AssetRepository
  events?: EventBus
  conversions?: ConversionQueue
  userId: string
}
