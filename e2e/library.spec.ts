import { expect, test } from '@playwright/test'
import { signIn, uploadUnique } from './helpers'

test('search filters the grid and shows an empty state for no matches', async ({ page }) => {
  await signIn(page)
  const tag = `search-${Date.now()}`
  await uploadUnique(page, tag)

  const search = page.getByPlaceholder(/search/i)
  await search.fill(tag)
  await expect(page.getByText(`${tag}.json`)).toBeVisible()

  await search.fill('zzz-no-such-asset-zzz')
  await expect(page.getByText(/no assets match/i)).toBeVisible()
})

test('dark mode toggle flips the theme class', async ({ page }) => {
  await signIn(page)
  const html = page.locator('html')
  const before = await html.getAttribute('class')
  await page.getByRole('button', { name: /toggle theme/i }).click()
  await expect(async () => {
    const after = await html.getAttribute('class')
    expect(after).not.toBe(before)
  }).toPass({ timeout: 5000 })
})
