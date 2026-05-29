import {
  assetInputSchema,
  createAsset,
  deleteAsset,
  getAsset,
  listAssets,
  requestConversion,
} from '@asset-locker/core'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { contextForUser, serviceContext } from './context'
import { getSession } from './session'

export const getSessionFn = createServerFn({ method: 'GET' }).handler(() => getSession())

export const loadLibraryFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ userId: z.string() }))
  .handler(({ data }) => listAssets(contextForUser(data.userId), { limit: 24 }))

export const loadAssetFn = createServerFn({ method: 'GET' })
  .inputValidator(z.object({ userId: z.string(), id: z.string() }))
  .handler(({ data }) => getAsset(contextForUser(data.userId), data.id))

export const listAssetsFn = createServerFn({ method: 'GET' })
  .inputValidator(
    z.object({ limit: z.number().optional(), cursor: z.string().nullable().optional() }),
  )
  .handler(async ({ data }) => listAssets(await serviceContext(), data))

export const getAssetFn = createServerFn({ method: 'GET' })
  .inputValidator(z.string().uuid())
  .handler(async ({ data }) => getAsset(await serviceContext(), data))

export const createAssetFn = createServerFn({ method: 'POST' })
  .inputValidator(assetInputSchema)
  .handler(async ({ data }) => createAsset(await serviceContext(), data))

export const deleteAssetFn = createServerFn({ method: 'POST' })
  .inputValidator(z.string().uuid())
  .handler(async ({ data }) => deleteAsset(await serviceContext(), data))

export const requestConversionFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ assetId: z.string().uuid(), format: z.enum(['gif', 'mp4']) }))
  .handler(async ({ data }) => requestConversion(await serviceContext(), data))
