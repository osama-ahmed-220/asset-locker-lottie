import handler, { createServerEntry } from '@tanstack/react-start/server-entry'
import { seedDemoUser } from './server/bootstrap'

const ready = seedDemoUser().catch(() => undefined)

export default createServerEntry({
  async fetch(request) {
    await ready
    return handler.fetch(request)
  },
})
