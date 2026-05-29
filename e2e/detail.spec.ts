import { expect, test } from '@playwright/test'
import { signIn, uploadUnique } from './helpers'

test('delete removes the asset from the grid', async ({ page }) => {
  await signIn(page)
  const tag = `delete-${Date.now()}`
  const name = await uploadUnique(page, tag)

  await page.getByText(name).first().click()
  await expect(page).toHaveURL(/\/asset\//)

  // Retry the click: a freshly server-rendered detail page can receive the click
  // before React hydrates, in which case the mutation doesn't fire.
  await expect(async () => {
    if (/\/asset\//.test(page.url())) {
      await page.getByRole('button', { name: /delete/i }).click()
    }
    await expect(page).toHaveURL(/\/library/, { timeout: 2000 })
  }).toPass({ timeout: 20000 })

  await expect(page.getByText(name)).toHaveCount(0)
})

test('requesting a GIF conversion from the UI enqueues a job', async ({ page }) => {
  await signIn(page)
  const tag = `convert-${Date.now()}`
  const name = await uploadUnique(page, tag)

  await page.getByText(name).first().click()
  await expect(page).toHaveURL(/\/asset\//)

  // The server function enqueues the job to RabbitMQ; the UI toasts on success.
  await expect(async () => {
    await page.getByRole('button', { name: /render gif/i }).click()
    await expect(page.getByText(/queued/i)).toBeVisible({ timeout: 2000 })
  }).toPass({ timeout: 20000 })
})
