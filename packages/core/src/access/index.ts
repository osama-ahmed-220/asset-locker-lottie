import type { Asset } from '../types'

export const canViewAsset = (asset: Pick<Asset, 'userId'>, userId: string) =>
  asset.userId === userId

export const canDeleteAsset = (asset: Pick<Asset, 'userId'>, userId: string) =>
  asset.userId === userId

export const canUploadAsset = (userId: string | null) => Boolean(userId)
