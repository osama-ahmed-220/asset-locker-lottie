import { expect, test } from '@playwright/test'
import { signIn, uniqueLottie, uploadUnique, uploadUniqueDotLottie } from './helpers'

test('sign in, upload through the WASM worker, see it in the grid', async ({ page }) => {
  await signIn(page)
  await expect(page.getByRole('heading', { name: /library/i })).toBeVisible()

  const tag = `upload-${Date.now()}`
  const name = await uploadUnique(page, tag)
  await expect(page.getByText(name)).toBeVisible()
  await expect(page.getByText('222×222').first()).toBeVisible()
})

test('detail page renders full metadata, live preview, and the raw JSON viewer', async ({
  page,
}) => {
  await signIn(page)
  const tag = `detail-${Date.now()}`
  const name = await uploadUnique(page, tag)

  await page.getByText(name).first().click()
  await expect(page).toHaveURL(/\/asset\//)
  await expect(page.getByText(/sha256:/i)).toBeVisible()
  await expect(page.getByText(/raw JSON/i)).toBeVisible()
  await expect(page.getByText(/fps/i)).toBeVisible()
  await expect(page.locator('canvas').first()).toBeVisible({ timeout: 10000 })
})

test('uploads a .lottie (zip) parsed by the Rust zip path', async ({ page }) => {
  await signIn(page)
  const tag = `dotlottie-${Date.now()}`
  const name = await uploadUniqueDotLottie(page, tag)
  await expect(page.getByText(name)).toBeVisible()
  await expect(page.getByText('222×222').first()).toBeVisible()
})

test('surfaces a client-side validation error for invalid JSON', async ({ page }) => {
  await signIn(page)
  await page.setInputFiles('input[type="file"]', 'e2e/fixtures/broken.json')
  await expect(page.getByText(/invalid|failed/i)).toBeVisible({ timeout: 15000 })
  await expect(page.getByText('broken.json')).toHaveCount(0)
})

test('a new upload appears in a second tab without a reload (realtime)', async ({
  page,
  context,
}) => {
  await signIn(page)
  const other = await context.newPage()
  await other.goto('/library', { waitUntil: 'networkidle' })
  await expect(other.getByRole('heading', { name: /library/i })).toBeVisible()

  const tag = `realtime-${Date.now()}`
  const name = `${tag}.json`
  await page.setInputFiles('input[type="file"]', {
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(uniqueLottie(tag))),
  })
  await expect(page.getByText(name)).toBeVisible({ timeout: 20000 })
  await expect(other.getByText(name)).toBeVisible({ timeout: 20000 })
})
