import { z } from 'zod'

const schema = z.object({
  RABBITMQ_URL: z.string().url(),
  REALTIME_PORT: z.coerce.number().int().positive().default(3003),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
})

export const env = schema.parse(process.env)
