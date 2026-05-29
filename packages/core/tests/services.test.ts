import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DuplicateError, ForbiddenError, NotFoundError, ValidationError } from '../src/errors'
import { createAsset, deleteAsset, getAsset, listAssets, requestConversion } from '../src/services'
import type { ConversionQueue, EventBus, ServiceContext } from '../src/services/context'
import { sampleAsset, validInput } from './fixtures'
import { memoryRepo } from './memory-repo'

const events: EventBus = { publish: vi.fn(async () => undefined) }
const conversions: ConversionQueue = { enqueue: vi.fn(async () => undefined) }

const ctxFor = (userId: string, repo = memoryRepo()): ServiceContext => ({
  assets: repo,
  events,
  conversions,
  userId,
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('createAsset', () => {
  it('inserts and publishes event', async () => {
    const repo = memoryRepo()
    const ctx = ctxFor('alice', repo)
    const asset = await createAsset(ctx, validInput)
    expect(asset.userId).toBe('alice')
    expect(repo.items).toHaveLength(1)
    expect(events.publish).toHaveBeenCalledWith(
      'user.alice.asset.created',
      expect.objectContaining({ id: asset.id }),
    )
  })

  it('rejects duplicate hash for same user', async () => {
    const repo = memoryRepo([sampleAsset({ userId: 'alice', contentHash: validInput.contentHash })])
    await expect(createAsset(ctxFor('alice', repo), validInput)).rejects.toBeInstanceOf(
      DuplicateError,
    )
  })

  it('allows same hash across users', async () => {
    const repo = memoryRepo([sampleAsset({ userId: 'bob', contentHash: validInput.contentHash })])
    const asset = await createAsset(ctxFor('alice', repo), validInput)
    expect(asset.userId).toBe('alice')
  })

  it('forbids upload without a user', async () => {
    await expect(createAsset(ctxFor('', memoryRepo()), validInput)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
  })

  it('rejects invalid input', async () => {
    await expect(createAsset(ctxFor('alice'), { ...validInput, width: -1 })).rejects.toBeInstanceOf(
      ValidationError,
    )
  })
})

describe('listAssets', () => {
  it('paginates with cursor', async () => {
    const repo = memoryRepo()
    const ctx = ctxFor('alice', repo)
    for (let i = 0; i < 3; i++) {
      await createAsset(ctx, { ...validInput, contentHash: String(i).padStart(64, '0') })
    }
    const first = await listAssets(ctx, { limit: 2 })
    expect(first.items).toHaveLength(2)
    expect(first.nextCursor).not.toBeNull()
    const second = await listAssets(ctx, { limit: 2, cursor: first.nextCursor })
    expect(second.items).toHaveLength(1)
    expect(second.nextCursor).toBeNull()
  })

  it('isolates users', async () => {
    const repo = memoryRepo([sampleAsset({ userId: 'bob' })])
    const { items } = await listAssets(ctxFor('alice', repo))
    expect(items).toEqual([])
  })
})

describe('getAsset', () => {
  it('returns owned asset', async () => {
    const asset = sampleAsset({ userId: 'alice' })
    const repo = memoryRepo([asset])
    const got = await getAsset(ctxFor('alice', repo), asset.id)
    expect(got.id).toBe(asset.id)
  })

  it('throws NotFound for missing id', async () => {
    await expect(getAsset(ctxFor('alice'), 'nope')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('throws Forbidden for other-user asset', async () => {
    const asset = sampleAsset({ userId: 'bob' })
    const repo = memoryRepo([asset])
    await expect(getAsset(ctxFor('alice', repo), asset.id)).rejects.toBeInstanceOf(ForbiddenError)
  })
})

describe('deleteAsset', () => {
  it('removes and publishes', async () => {
    const asset = sampleAsset({ userId: 'alice' })
    const repo = memoryRepo([asset])
    await deleteAsset(ctxFor('alice', repo), asset.id)
    expect(repo.items).toHaveLength(0)
    expect(events.publish).toHaveBeenCalledWith('user.alice.asset.deleted', { id: asset.id })
  })

  it('throws NotFound for a missing asset', async () => {
    await expect(deleteAsset(ctxFor('alice'), 'nope')).rejects.toBeInstanceOf(NotFoundError)
  })

  it('forbids deleting another user asset', async () => {
    const asset = sampleAsset({ userId: 'bob' })
    const repo = memoryRepo([asset])
    await expect(deleteAsset(ctxFor('alice', repo), asset.id)).rejects.toBeInstanceOf(
      ForbiddenError,
    )
  })
})

describe('requestConversion', () => {
  it('enqueues a job for an owned asset', async () => {
    const asset = sampleAsset({ userId: 'alice' })
    const repo = memoryRepo([asset])
    await requestConversion(ctxFor('alice', repo), { assetId: asset.id, format: 'gif' })
    expect(conversions.enqueue).toHaveBeenCalledWith({ assetId: asset.id, format: 'gif' })
  })

  it('refuses non-owner', async () => {
    const asset = sampleAsset({ userId: 'bob' })
    const repo = memoryRepo([asset])
    await expect(
      requestConversion(ctxFor('alice', repo), { assetId: asset.id, format: 'mp4' }),
    ).rejects.toBeInstanceOf(ForbiddenError)
  })

  it('rejects an unsupported format', async () => {
    const asset = sampleAsset({ userId: 'alice' })
    const repo = memoryRepo([asset])
    await expect(
      requestConversion(ctxFor('alice', repo), {
        assetId: asset.id,
        format: 'webm' as 'gif',
      }),
    ).rejects.toBeInstanceOf(ValidationError)
  })

  it('errors when no conversion queue is configured', async () => {
    const asset = sampleAsset({ userId: 'alice' })
    const ctx: ServiceContext = { assets: memoryRepo([asset]), events, userId: 'alice' }
    await expect(
      requestConversion(ctx, { assetId: asset.id, format: 'gif' }),
    ).rejects.toBeInstanceOf(ValidationError)
  })
})
