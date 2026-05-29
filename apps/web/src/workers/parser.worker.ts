import init, { parse_dotlottie, parse_json } from '../wasm/lottie_parser'

let ready: Promise<void> | null = null

const ensureReady = () => {
  if (!ready) ready = init().then(() => undefined)
  return ready
}

export interface ParsedMetadata {
  width: number
  height: number
  frame_rate: number
  duration_seconds: number
  layer_count: number
  byte_size: number
  content_hash: string
  middle_frame: number
}

export type ParseRequest =
  | { id: string; kind: 'json'; bytes: ArrayBuffer }
  | { id: string; kind: 'lottie'; bytes: ArrayBuffer }

export type ParseResponse =
  | { id: string; ok: true; meta: ParsedMetadata; rawJson: unknown; thumbnail: ArrayBuffer | null }
  | { id: string; ok: false; error: string }

self.addEventListener('message', async (event: MessageEvent<ParseRequest>) => {
  const req = event.data
  try {
    await ensureReady()
    const view = new Uint8Array(req.bytes)
    const meta = (req.kind === 'json' ? parse_json(view) : parse_dotlottie(view)) as ParsedMetadata
    // For .json the bytes are the animation; for .lottie we pull the animation
    // JSON out of the zip. Both are required so the asset stores its raw JSON.
    const rawText =
      req.kind === 'json' ? new TextDecoder().decode(view) : await extractJsonFromZip(view)
    const rawJson = JSON.parse(rawText)
    // The thumbnail is a best-effort extra: time-box it and swallow failures so a
    // slow/failed render never blocks the upload.
    const thumbnail = await withTimeout(
      renderThumbnail(rawText, meta.middle_frame, meta.width, meta.height),
      3000,
    ).catch(() => null)
    const out: ParseResponse = { id: req.id, ok: true, meta, rawJson, thumbnail }
    if (thumbnail) (self as unknown as Worker).postMessage(out, [thumbnail])
    else (self as unknown as Worker).postMessage(out)
  } catch (err) {
    const out: ParseResponse = {
      id: req.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    }
    ;(self as unknown as Worker).postMessage(out)
  }
})

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ])
}

async function renderThumbnail(
  rawJson: string,
  middleFrame: number,
  width: number,
  height: number,
): Promise<ArrayBuffer | null> {
  if (typeof OffscreenCanvas === 'undefined') return null
  try {
    const { default: lottie } = await import('lottie-web')
    const targetWidth = Math.min(width, 512)
    const ratio = targetWidth / width
    const canvas = new OffscreenCanvas(targetWidth, Math.round(height * ratio))
    const anim = lottie.loadAnimation({
      // @ts-expect-error lottie-web typing predates OffscreenCanvas
      container: canvas,
      renderer: 'canvas',
      autoplay: false,
      loop: false,
      animationData: JSON.parse(rawJson),
      rendererSettings: {
        context: canvas.getContext('2d') as unknown as CanvasRenderingContext2D,
        clearCanvas: true,
      },
    })
    anim.goToAndStop(middleFrame, true)
    await new Promise((r) => setTimeout(r, 0))
    const blob = await canvas.convertToBlob({ type: 'image/png' })
    anim.destroy()
    return await blob.arrayBuffer()
  } catch {
    return null
  }
}

async function extractJsonFromZip(bytes: Uint8Array): Promise<string> {
  const { unzipSync } = await import('fflate')
  const entries = unzipSync(bytes)
  const key = Object.keys(entries).find((k) => k.startsWith('animations/') && k.endsWith('.json'))
  const entry = key ? entries[key] : undefined
  if (!entry) throw new Error('no animations/*.json in .lottie')
  return new TextDecoder().decode(entry)
}
