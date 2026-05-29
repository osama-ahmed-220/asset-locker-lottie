import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
  server: {
    port: Number(process.env.WEB_PORT ?? 3000),
  },
  plugins: [tsconfigPaths(), tanstackStart(), viteReact()],
  worker: {
    format: 'es',
  },
  // Better Auth must load from node_modules at runtime, not be bundled: bundling
  // deduped its Zod to a copy without `.meta()` and crashed the built server.
  // It's a direct dependency of this app, so it resolves at runtime. Other node
  // deps (postgres, drizzle, etc.) are transitive and bundle without issue.
  ssr: {
    external: ['better-auth'],
  },
})
