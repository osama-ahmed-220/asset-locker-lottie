import type { Asset, AssetInput } from '../src/types'

export const validInput: AssetInput = {
  name: 'pulse.json',
  fileFormat: 'json',
  width: 512,
  height: 512,
  frameRate: 30,
  durationSeconds: 2,
  layerCount: 3,
  byteSize: 12_400,
  contentHash: 'a'.repeat(64),
  rawJson: { v: '5.7.1', w: 512, h: 512 },
}

export const sampleAsset = (overrides: Partial<Asset> = {}): Asset => ({
  id: '00000000-0000-0000-0000-000000000001',
  userId: 'user-1',
  name: 'pulse.json',
  fileFormat: 'json',
  width: 512,
  height: 512,
  frameRate: 30,
  durationSeconds: 2,
  layerCount: 3,
  byteSize: 12_400,
  contentHash: 'a'.repeat(64),
  rawJson: {},
  thumbnailUrl: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  ...overrides,
})
