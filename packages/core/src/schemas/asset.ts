import { z } from 'zod'
import { jsonValueSchema } from '../json'
import { fileFormatSchema, lottieMetadataSchema } from './lottie'

export const assetInputSchema = lottieMetadataSchema.extend({
  name: z.string().min(1).max(255),
  fileFormat: fileFormatSchema,
  rawJson: jsonValueSchema,
  thumbnail: z.instanceof(Uint8Array).nullable().optional(),
})

export const assetSchema = z.object({
  id: z.string().uuid(),
  userId: z.string(),
  name: z.string(),
  fileFormat: fileFormatSchema,
  width: z.number().int(),
  height: z.number().int(),
  frameRate: z.number(),
  durationSeconds: z.number(),
  layerCount: z.number().int(),
  byteSize: z.number().int(),
  contentHash: z.string(),
  rawJson: jsonValueSchema,
  thumbnailUrl: z.string().nullable(),
  createdAt: z.date(),
})

export const listArgsSchema = z.object({
  limit: z.number().int().min(1).max(100).default(24),
  cursor: z.string().nullable().optional(),
})
