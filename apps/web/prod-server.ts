import { existsSync, statSync } from 'node:fs'
import { join, normalize } from 'node:path'
import ssr from './dist/server/server.js'

// The Vite build splits into dist/client (static assets) and dist/server
// (the SSR handler). This entry serves the client assets and falls through to
// SSR for everything else, so the whole app runs from a single Bun process.
const clientDir = join(import.meta.dir, 'dist', 'client')
const port = Number(process.env.PORT ?? process.env.WEB_PORT ?? 3000)

const ssrFetch = (ssr as { fetch: (req: Request) => Response | Promise<Response> }).fetch

Bun.serve({
  port,
  idleTimeout: 60,
  async fetch(req) {
    const { pathname } = new URL(req.url)
    if (pathname !== '/') {
      const filePath = normalize(join(clientDir, pathname))
      if (filePath.startsWith(clientDir) && existsSync(filePath) && statSync(filePath).isFile()) {
        return new Response(Bun.file(filePath), {
          headers: pathname.startsWith('/assets/')
            ? { 'cache-control': 'public, max-age=31536000, immutable' }
            : undefined,
        })
      }
    }
    return ssrFetch(req)
  },
})

console.log(`asset-locker web listening on http://localhost:${port}`)
