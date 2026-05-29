import type { IncomingMessage } from 'node:http'
import type { WebSocket } from 'ws'
import type { Broker } from './broker'
import { logger } from './logger'

export async function handleConnection(socket: WebSocket, req: IncomingMessage, broker: Broker) {
  const userId = userIdFromRequest(req)
  if (!userId) {
    socket.close(1008, 'missing user')
    return
  }

  const unbind = await broker.bindUser(userId, (event) => {
    socket.send(JSON.stringify(event))
  })

  socket.on('close', () => {
    void unbind().catch((err) => logger.warn({ err }, 'unbind failed'))
  })

  socket.send(JSON.stringify({ type: 'connected', userId }))
}

function userIdFromRequest(req: IncomingMessage): string | null {
  const url = new URL(req.url ?? '/', 'http://localhost')
  return url.searchParams.get('userId')
}
