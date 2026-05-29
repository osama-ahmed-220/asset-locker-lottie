import { z } from 'zod'

export const lottieMetadataSchema = z.object({
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  frameRate: z.number().positive(),
  durationSeconds: z.number().positive(),
  layerCount: z.number().int().nonnegative(),
  byteSize: z.number().int().positive(),
  contentHash: z.string().regex(/^[a-f0-9]{64}$/),
})

export const fileFormatSchema = z.enum(['json', 'lottie'])
