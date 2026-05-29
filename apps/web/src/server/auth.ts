import { createAuth } from '@asset-locker/auth'
import { db } from './db'
import { env } from './env'

export const auth = createAuth({ db, secret: env.AUTH_SECRET, baseURL: env.APP_URL })

export type Session = typeof auth.$Infer.Session
