import { type Page, expect } from '@playwright/test'

export const DEMO_EMAIL = 'demo@asset-locker.local'
export const DEMO_PASSWORD = 'demo-password-12345'

// The login form is pre-filled with the demo credentials, seeded on the
// server's first request. Retry the submit because the server-rendered button
// can be clicked before React hydrates.
export async function signIn(page: Page) {
  await page.goto('/login', { waitUntil: 'networkidle' })
  await expect(async () => {
    await page.getByRole('button', { name: /^sign in$/i }).click()
    await expect(page).toHaveURL(/\/library/, { timeout: 2000 })
  }).toPass({ timeout: 20000 })
}

// A unique, valid Lottie so its SHA-256 differs from prior runs (no dedup hit).
export function uniqueLottie(tag: string) {
  return {
    v: '5.7.1',
    fr: 30,
    ip: 0,
    op: 60,
    w: 222,
    h: 222,
    nm: tag,
    ddd: 0,
    assets: [],
    layers: [
      {
        ddd: 0,
        ind: 1,
        ty: 4,
        nm: 'l',
        sr: 1,
        ks: {},
        ao: 0,
        shapes: [],
        ip: 0,
        op: 60,
        st: 0,
        bm: 0,
      },
    ],
  }
}

export async function uploadUnique(page: Page, tag: string) {
  const name = `${tag}.json`
  await page.setInputFiles('input[type="file"]', {
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(uniqueLottie(tag))),
  })
  await expect(page.getByText(name)).toBeVisible({ timeout: 20000 })
  return name
}

export async function uploadUniqueDotLottie(page: Page, tag: string) {
  const { strToU8, zipSync } = await import('fflate')
  const animation = uniqueLottie(tag)
  const manifest = { version: '1.0', animations: [{ id: tag }] }
  const zip = zipSync({
    'manifest.json': strToU8(JSON.stringify(manifest)),
    [`animations/${tag}.json`]: strToU8(JSON.stringify(animation)),
  })
  const name = `${tag}.lottie`
  await page.setInputFiles('input[type="file"]', {
    name,
    mimeType: 'application/zip',
    buffer: Buffer.from(zip),
  })
  await expect(page.getByText(name)).toBeVisible({ timeout: 20000 })
  return name
}
