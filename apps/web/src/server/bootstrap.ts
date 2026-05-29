import { auth } from './auth'
import { db } from './db'
import { logger } from './logger'

const DEMO_EMAIL = 'demo@asset-locker.local'
const DEMO_PASSWORD = 'demo-password-12345'
const DEMO_NAME = 'Demo'

export const seedDemoUser = async () => {
  const existing = await db.query.users.findFirst({ where: (u, { eq }) => eq(u.email, DEMO_EMAIL) })
  if (existing) return
  try {
    await auth.api.signUpEmail({
      body: { email: DEMO_EMAIL, password: DEMO_PASSWORD, name: DEMO_NAME },
    })
    logger.info({ email: DEMO_EMAIL }, 'seeded demo user')
  } catch (err) {
    logger.warn({ err }, 'failed to seed demo user')
  }
}
