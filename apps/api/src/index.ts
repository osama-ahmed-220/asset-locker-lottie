import { OpenAPIHono } from '@hono/zod-openapi'
import { apiReference } from '@scalar/hono-api-reference'
import { env } from './env'
import { logger } from './logger'
import { assets } from './routes/assets'

const app = new OpenAPIHono()

app.use('*', async (c, next) => {
  const start = Date.now()
  await next()
  logger.info({
    method: c.req.method,
    path: c.req.path,
    ms: Date.now() - start,
    status: c.res.status,
  })
})

app.get('/health', (c) => c.json({ ok: true }))
app.get('/ready', (c) => c.json({ ok: true }))

app.route('/api/v1/assets', assets)

app.doc('/api/v1/openapi.json', {
  openapi: '3.1.0',
  info: { title: 'Asset Locker API', version: '1.0.0' },
  servers: [{ url: env.API_URL }],
})

app.get('/api/v1/docs', apiReference({ spec: { url: '/api/v1/openapi.json' } }))

export default {
  port: env.API_PORT,
  fetch: app.fetch,
}

logger.info({ port: env.API_PORT }, 'api listening')
