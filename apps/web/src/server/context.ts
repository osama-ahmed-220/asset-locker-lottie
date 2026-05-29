import type { ServiceContext } from '@asset-locker/core'
import { assetRepository } from '@asset-locker/db/repository'
import { publishEvent } from './broker'
import { db } from './db'
import { enqueueConversion } from './queue'
import { requireSession } from './session'

export const contextForUser = (userId: string): ServiceContext => ({
  assets: assetRepository(db),
  events: { publish: publishEvent },
  conversions: { enqueue: enqueueConversion },
  userId,
})

export const serviceContext = async (): Promise<ServiceContext> => {
  const session = await requireSession()
  return contextForUser(session.user.id)
}
