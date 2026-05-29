import { expect, test } from '@playwright/test'
import { signIn } from './helpers'

test('unauthenticated visit to /library redirects to /login', async ({ page }) => {
  await page.goto('/library')
  await expect(page).toHaveURL(/\/login/)
})

test('unauthenticated visit to /asset/$id redirects to /login', async ({ page }) => {
  await page.goto('/asset/00000000-0000-0000-0000-000000000000')
  await expect(page).toHaveURL(/\/login/)
})

test('sign up a new account lands in the library', async ({ page }) => {
  await page.goto('/login', { waitUntil: 'networkidle' })
  await expect(async () => {
    await page.getByRole('button', { name: /need an account/i }).click()
    await expect(page.getByPlaceholder('Name')).toBeVisible({ timeout: 1500 })
  }).toPass({ timeout: 15000 })

  const email = `signup-${Date.now()}@test.local`
  await page.getByPlaceholder('Name').fill('New User')
  await page.getByPlaceholder('email@example.com').fill(email)
  await page.getByPlaceholder('password').fill('signup-pw-12345')
  await page.getByRole('button', { name: /create account/i }).click()
  await expect(page).toHaveURL(/\/library/, { timeout: 15000 })
})

test('sign out returns to login and re-guards protected routes', async ({ page }) => {
  await signIn(page)
  await page.getByRole('button', { name: /sign out/i }).click()
  await expect(page).toHaveURL(/\/login/, { timeout: 15000 })
  await page.goto('/library')
  await expect(page).toHaveURL(/\/login/)
})
