import { mkdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { env } from './env'

export const storageDir = (...parts: string[]) => join(env.STORAGE_PATH, ...parts)

export const ensureDir = async (path: string) => {
  await mkdir(path, { recursive: true })
}

export const removeDir = async (path: string) => {
  await rm(path, { recursive: true, force: true })
}
