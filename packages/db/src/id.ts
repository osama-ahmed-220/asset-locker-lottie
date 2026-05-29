import { randomBytes } from 'node:crypto'

export const createId = () => randomBytes(16).toString('hex')
