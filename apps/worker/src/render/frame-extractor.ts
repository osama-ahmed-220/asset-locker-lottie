import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import puppeteer from 'puppeteer'

interface Args {
  rawJson: unknown
  width: number
  height: number
  frameRate: number
  durationSeconds: number
  outDir: string
}

const HTML = (json: unknown, w: number, h: number) => `
<!doctype html>
<html><head><meta charset="utf-8"><style>
  html, body { margin: 0; padding: 0; background: #fff; }
  #c { width: ${w}px; height: ${h}px; }
</style></head>
<body>
  <div id="c"></div>
  <script src="https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie.min.js"></script>
  <script>
    const data = ${JSON.stringify(json)};
    window.__anim = lottie.loadAnimation({
      container: document.getElementById('c'),
      renderer: 'canvas',
      autoplay: false,
      loop: false,
      animationData: data,
    });
    window.__seek = (f) => new Promise((r) => {
      window.__anim.goToAndStop(f, true);
      requestAnimationFrame(() => requestAnimationFrame(r));
    });
  </script>
</body></html>
`

export async function extractFrames({
  rawJson,
  width,
  height,
  frameRate,
  durationSeconds,
  outDir,
}: Args): Promise<string[]> {
  await mkdir(outDir, { recursive: true })
  const totalFrames = Math.max(1, Math.round(frameRate * durationSeconds))
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })
  try {
    const page = await browser.newPage()
    await page.setViewport({ width, height, deviceScaleFactor: 1 })
    await page.setContent(HTML(rawJson, width, height), { waitUntil: 'networkidle0' })
    await page.waitForFunction(
      () => typeof (window as unknown as { __seek?: unknown }).__seek === 'function',
    )

    const paths: string[] = []
    for (let i = 0; i < totalFrames; i++) {
      await page.evaluate(
        (frame) => (window as unknown as { __seek: (f: number) => Promise<void> }).__seek(frame),
        i,
      )
      const buf = await page.screenshot({
        type: 'png',
        omitBackground: false,
        clip: { x: 0, y: 0, width, height },
      })
      const path = join(outDir, `frame-${String(i).padStart(5, '0')}.png`)
      await writeFile(path, buf)
      paths.push(path)
    }
    return paths
  } finally {
    await browser.close()
  }
}
