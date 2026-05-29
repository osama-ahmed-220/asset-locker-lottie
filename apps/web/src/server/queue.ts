import { type Channel, type ChannelModel, connect } from 'amqplib'
import { env } from './env'
import { logger } from './logger'

const EXCHANGE = 'jobs.conversion'

let model: ChannelModel | null = null
let channel: Channel | null = null
let pending: Promise<Channel> | null = null

const open = async (): Promise<Channel> => {
  model = await connect(env.RABBITMQ_URL)
  const ch = await model.createChannel()
  await ch.assertExchange(EXCHANGE, 'direct', { durable: true })
  ch.on('error', (err) => logger.error({ err }, 'amqp jobs channel error'))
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

export const enqueueConversion = async (job: { assetId: string; format: 'gif' | 'mp4' }) => {
  const ch = await getChannel()
  ch.publish(EXCHANGE, `convert.${job.format}`, Buffer.from(JSON.stringify(job)), {
    persistent: true,
  })
}
