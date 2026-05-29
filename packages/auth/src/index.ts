import { type Database, accounts, sessions, users, verifications } from '@asset-locker/db'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'

export interface AuthOptions {
  db: Database
  secret: string
  baseURL: string
  trustedOrigins?: string[]
}

export function createAuth({ db, secret, baseURL, trustedOrigins }: AuthOptions) {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    secret,
    baseURL,
    // The dev server binds to whatever port is free (3000 is often taken), and
    // tests run on yet another port. Trust any localhost origin so browser
    // sign-in works regardless of the port the app ends up on.
    trustedOrigins: trustedOrigins ?? ['http://localhost:*', 'http://127.0.0.1:*'],
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
  })
}

export type Auth = ReturnType<typeof createAuth>

export const userIdFromHeaders = async (auth: Auth, headers: Headers): Promise<string | null> => {
  const session = await auth.api.getSession({ headers })
  return session?.user.id ?? null
}
