import { expect, test } from '@playwright/test'

test('follows device theme changes on the timer and schedule', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')

  const root = page.locator('html')
  await expect(root).toHaveCSS('color-scheme', 'dark')
  await expect(root).toHaveCSS('background-color', 'rgb(20, 24, 22)')
  await expect(page.getByRole('button', { name: 'Start fast' })).toBeVisible()

  await page.getByRole('button', { name: 'Schedule', exact: true }).click()
  const duration = page.getByLabel('Fasting duration')
  await expect(duration).toHaveCSS('color-scheme', 'dark')

  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveCSS('background-color', 'rgb(246, 247, 241)')
  await expect(duration).toHaveCSS('color-scheme', 'light')
})
