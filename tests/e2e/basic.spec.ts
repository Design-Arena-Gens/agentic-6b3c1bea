import { test, expect } from '@playwright/test'

test.skip('app loads and shows canvas', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('canvas')).toBeVisible()
})

