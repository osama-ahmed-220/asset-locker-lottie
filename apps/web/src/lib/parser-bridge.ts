import type { JsonValue } from '@asset-locker/core'
import type { ParseRequest, ParseResponse, ParsedMetadata } from '../workers/parser.worker'

export interface ParseResult {
  metadata: ParsedMetadata
  rawJson: JsonValue
  thumbnail: Blob | null
}

let worker: Worker | null = null
const pending = new Map<string, (r: ParseResponse) => void>()

const getWorker = () => {
  if (!worker) {
    worker = new Worker(new URL('../workers/parser.worker.ts', import.meta.url), { type: 'module' })
    worker.addEventListener('message', (event: MessageEvent<ParseResponse>) => {
      pending.get(event.data.id)?.(event.data)
      pending.delete(event.data.id)
    })
  }
  return worker
}

export async function parseFile(file: File): Promise<ParseResult> {
  const kind = file.name.toLowerCase().endsWith('.lottie') ? 'lottie' : 'json'
  const bytes = await file.arrayBuffer()
  const id = crypto.randomUUID()
  const reply = new Promise<ParseResponse>((resolve) => pending.set(id, resolve))
  const req: ParseRequest = { id, kind, bytes }
  getWorker().postMessage(req, [bytes])
  const res = await reply
  if (!res.ok) throw new Error(res.error)
  return {
    metadata: res.meta,
    rawJson: res.rawJson as JsonValue,
    thumbnail: res.thumbnail ? new Blob([res.thumbnail], { type: 'image/png' }) : null,
  }
}
