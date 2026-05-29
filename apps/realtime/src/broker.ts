import { type Channel, type ChannelModel, connect } from 'amqplib'
import { logger } from './logger'

export interface Broker {
  channel: Channel
  bindUser: (userId: string, onEvent: (payload: unknown) => void) => Promise<() => Promise<void>>
  close: () => Promise<void>
}

const EVENTS_EXCHANGE = 'events.assets'

export async function connectBroker(url: string): Promise<Broker> {
  const conn: ChannelModel = await connect(url)
  const channel = await conn.createChannel()
  await channel.assertExchange(EVENTS_EXCHANGE, 'topic', { durable: true })

  conn.on('error', (err) => logger.error({ err }, 'amqp connection error'))

  return {
    channel,
    async bindUser(userId, onEvent) {
      const queue = await channel.assertQueue('', { exclusive: true, autoDelete: true })
      await channel.bindQueue(queue.queue, EVENTS_EXCHANGE, `user.${userId}.#`)
      const { consumerTag } = await channel.consume(queue.queue, (msg) => {
        if (!msg) return
        try {
          onEvent(JSON.parse(msg.content.toString()))
        } catch (err) {
          logger.warn({ err }, 'bad payload')
        }
        channel.ack(msg)
      })
      return async () => {
        await channel.cancel(consumerTag)
        await channel.deleteQueue(queue.queue)
      }
    },
    async close() {
      await channel.close()
      await conn.close()
    },
  }
}
