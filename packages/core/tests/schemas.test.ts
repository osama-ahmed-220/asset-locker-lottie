import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { assetInputSchema, lottieMetadataSchema } from '../src/schemas'
import { validInput } from './fixtures'

describe('lottieMetadataSchema', () => {
  it('accepts valid metadata', () => {
    const { contentHash, name, fileFormat, rawJson, thumbnail, ...meta } = validInput
    expect(lottieMetadataSchema.parse({ ...meta, contentHash })).toBeDefined()
  })

  it('rejects zero dimensions', () => {
    expect(() =>
      lottieMetadataSchema.parse({
        width: 0,
        height: 100,
        frameRate: 30,
        durationSeconds: 1,
        layerCount: 1,
        byteSize: 1,
        contentHash: 'a'.repeat(64),
      }),
    ).toThrow()
  })

  it('rejects non-hex content hash', () => {
    expect(() =>
      lottieMetadataSchema.parse({
        width: 1,
        height: 1,
        frameRate: 1,
        durationSeconds: 1,
        layerCount: 0,
        byteSize: 1,
        contentHash: 'zzz',
      }),
    ).toThrow()
  })

  it('property: positive dimensions always accepted with valid hash', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 4096 }),
        fc.integer({ min: 1, max: 4096 }),
        fc.float({ min: Math.fround(0.1), max: 120, noNaN: true, noDefaultInfinity: true }),
        fc.float({ min: Math.fround(0.001), max: 600, noNaN: true, noDefaultInfinity: true }),
        fc.integer({ min: 0, max: 1000 }),
        fc.integer({ min: 1, max: 26_214_400 }),
        (w, h, fr, dur, layers, size) => {
          const parsed = lottieMetadataSchema.safeParse({
            width: w,
            height: h,
            frameRate: fr,
            durationSeconds: dur,
            layerCount: layers,
            byteSize: size,
            contentHash: 'a'.repeat(64),
          })
          expect(parsed.success).toBe(true)
        },
      ),
    )
  })
})

describe('assetInputSchema', () => {
  it('accepts valid input', () => {
    expect(assetInputSchema.parse(validInput)).toBeDefined()
  })

  it('rejects empty name', () => {
    expect(() => assetInputSchema.parse({ ...validInput, name: '' })).toThrow()
  })

  it('rejects unknown file format', () => {
    expect(() => assetInputSchema.parse({ ...validInput, fileFormat: 'gif' })).toThrow()
  })
})
