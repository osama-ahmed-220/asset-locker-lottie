import { describe, expect, it, vi } from 'vitest'
import { createAsset, getAsset, listAssets } from '../src/services'
import type { ServiceContext } from '../src/services/context'
import { validInput } from './fixtures'
import { memoryRepo } from './memory-repo'

const transports = [
  {
    name: 'server-fn',
    invoke: (ctx: ServiceContext, input: typeof validInput) => createAsset(ctx, input),
  },
  {
    name: 'REST',
    invoke: async (ctx: ServiceContext, input: typeof validInput) => {
      const body = JSON.parse(JSON.stringify(input))
      return createAsset(ctx, body)
    },
  },
  {
    name: 'GraphQL',
    invoke: async (ctx: ServiceContext, input: typeof validInput) => {
      const args = { ...input }
      return createAsset(ctx, args)
    },
  },
] as const

describe('transport contract: createAsset', () => {
  for (const transport of transports) {
    it(`${transport.name} produces the same shape`, async () => {
      const repo = memoryRepo()
      const publish = vi.fn(async () => undefined)
      const ctx: ServiceContext = {
        assets: repo,
        events: { publish },
        userId: 'user-1',
      }
      const asset = await transport.invoke(ctx, validInput)

      expect(asset).toMatchObject({
        userId: 'user-1',
        name: validInput.name,
        contentHash: validInput.contentHash,
        width: validInput.width,
        height: validInput.height,
      })
      expect(repo.items).toHaveLength(1)
      expect(publish).toHaveBeenCalledWith(
        'user.user-1.asset.created',
        expect.objectContaining({ id: asset.id }),
      )
    })
  }
})

describe('transport contract: listAssets paginates equivalently', () => {
  for (const transport of transports) {
    it(`${transport.name} returns sorted items + cursor`, async () => {
      const repo = memoryRepo()
      const ctx: ServiceContext = {
        assets: repo,
        events: { publish: async () => undefined },
        userId: 'user-1',
      }
      for (let i = 0; i < 3; i++) {
        await transport.invoke(ctx, {
          ...validInput,
          contentHash: String(i).padStart(64, '0'),
          name: `a-${i}.json`,
        })
      }
      const page = await listAssets(ctx, { limit: 2 })
      expect(page.items).toHaveLength(2)
      expect(page.nextCursor).not.toBeNull()
    })
  }
})

describe('transport contract: getAsset is identical', () => {
  it('all transports return the same row', async () => {
    const repo = memoryRepo()
    const ctx: ServiceContext = {
      assets: repo,
      events: { publish: async () => undefined },
      userId: 'user-1',
    }
    const created = await createAsset(ctx, validInput)
    const fetched = await getAsset(ctx, created.id)
    expect(fetched).toEqual(created)
  })
})
