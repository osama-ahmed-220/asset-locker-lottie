import { userIdFromHeaders } from '@asset-locker/auth'
import { createYoga } from 'graphql-yoga'
import { auth } from './auth'
import { env } from './env'
import { logger } from './logger'
import { schema } from './schema'

const yoga = createYoga({
  schema,
  landingPage: false,
  graphqlEndpoint: '/graphql',
  context: async ({ request }) => ({
    userId: await userIdFromHeaders(auth, request.headers),
  }),
})

export default {
  port: env.GRAPHQL_PORT,
  fetch: yoga.fetch,
}

logger.info({ port: env.GRAPHQL_PORT }, 'graphql listening')
