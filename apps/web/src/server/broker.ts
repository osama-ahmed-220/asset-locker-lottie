import { type Channel, type ChannelModel, connect } from 'amqplib'
import { env } from './env'
import { logger } from './logger'

const EXCHANGE = 'events.assets'

let model: ChannelModel | null = null
let channel: Channel | null = null
let pending: Promise<Channel> | null = null

const open = async (): Promise<Channel> => {
  model = await connect(env.RABBITMQ_URL)
  const ch = await model.createChannel()
  await ch.assertExchange(EXCHANGE, 'topic', { durable: true })
  ch.on('error', (err) => logger.error({ err }, 'amqp channel error'))
  model.on('close', () => {
    channel = null
    pending = null
  })
  channel = ch
  return ch
}

const getChannel = (): Promise<Channel> => {
  if (channel) return Promise.resolve(channel)
  if (!pending) pending = open()
  return pending
}

export const publishEvent = async (routingKey: string, payload: unknown) => {
  const ch = await getChannel()
  ch.publish(EXCHANGE, routingKey, Buffer.from(JSON.stringify(payload)), { persistent: true })
}

export const closeBroker = async () => {
  if (channel) await channel.close()
  if (model) await model.close()
  channel = null
  model = null
  pending = null
}
