import { connect } from 'amqplib'
import { env } from './env'
import { handleConversionJob } from './jobs/convert'
import { logger } from './logger'

const conn = await connect(env.RABBITMQ_URL)
const channel = await conn.createChannel()

await channel.assertExchange('jobs.conversion', 'direct', { durable: true })
await channel.assertQueue('conversion.gif', { durable: true })
await channel.assertQueue('conversion.mp4', { durable: true })
await channel.bindQueue('conversion.gif', 'jobs.conversion', 'convert.gif')
await channel.bindQueue('conversion.mp4', 'jobs.conversion', 'convert.mp4')
await channel.prefetch(2)

for (const [queue, format] of [
  ['conversion.gif', 'gif'],
  ['conversion.mp4', 'mp4'],
] as const) {
  await channel.consume(queue, async (msg) => {
    if (!msg) return
    try {
      const payload = JSON.parse(msg.content.toString())
      await handleConversionJob({ ...payload, format })
      channel.ack(msg)
    } catch (err) {
      logger.error({ err }, 'conversion failed')
      channel.nack(msg, false, false)
    }
  })
}

logger.info('worker started')

const shutdown = async () => {
  await channel.close()
  await conn.close()
  process.exit(0)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
