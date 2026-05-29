import { WebSocketServer } from 'ws'
import { connectBroker } from './broker'
import { env } from './env'
import { handleConnection } from './hub'
import { logger } from './logger'

const wss = new WebSocketServer({ port: env.REALTIME_PORT })
const broker = await connectBroker(env.RABBITMQ_URL)

wss.on('connection', (socket, req) => handleConnection(socket, req, broker))
wss.on('listening', () => logger.info({ port: env.REALTIME_PORT }, 'realtime listening'))

const shutdown = async () => {
  logger.info('shutting down')
  wss.close()
  await broker.close()
  process.exit(0)
}

process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
