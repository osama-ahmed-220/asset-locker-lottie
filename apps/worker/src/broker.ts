import { type Channel, type ChannelModel, connect } from 'amqplib'
import { env } from './env'
import { logger } from './logger'

const EVENTS = 'events.assets'

let model: ChannelModel | null = null
let channel: Channel | null = null

const open = async (): Promise<Channel> => {
  model = await connect(env.RABBITMQ_URL)
  const ch = await model.createChannel()
  await ch.assertExchange(EVENTS, 'topic', { durable: true })
  ch.on('error', (err) => logger.error({ err }, 'amqp error'))
  channel = ch
  return ch
}

export const publishEvent = async (routingKey: string, payload: unknown) => {
  const ch = channel ?? (await open())
  ch.publish(EVENTS, routingKey, Buffer.from(JSON.stringify(payload)), { persistent: true })
}
