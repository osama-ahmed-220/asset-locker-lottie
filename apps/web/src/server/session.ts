import { getRequest, setResponseStatus } from '@tanstack/react-start/server'
import { type Session, auth } from './auth'

export const getSession = async (): Promise<Session | null> => {
  const req = getRequest()
  if (!req) return null
  return auth.api.getSession({ headers: req.headers })
}

export const requireSession = async (): Promise<Session> => {
  const req = getRequest()
  if (!req) {
    setResponseStatus(401)
    throw new Error('unauthorized')
  }
  const session = await auth.api.getSession({ headers: req.headers })
  if (!session) {
    setResponseStatus(401)
    throw new Error('unauthorized')
  }
  return session
}
