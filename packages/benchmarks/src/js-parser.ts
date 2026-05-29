export interface JsMetadata {
  width: number
  height: number
  frameRate: number
  durationSeconds: number
  layerCount: number
  byteSize: number
  contentHash: string
}

export async function parseLottieJs(bytes: Uint8Array): Promise<JsMetadata> {
  const text = new TextDecoder().decode(bytes)
  const json = JSON.parse(text)
  const hash = await sha256Hex(bytes)
  return {
    width: json.w,
    height: json.h,
    frameRate: json.fr,
    durationSeconds: (json.op - json.ip) / json.fr,
    layerCount: Array.isArray(json.layers) ? json.layers.length : 0,
    byteSize: bytes.byteLength,
    contentHash: hash,
  }
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
