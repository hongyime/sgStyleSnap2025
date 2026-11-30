import { test, expect } from '@playwright/test'

const ROUTES = ['/', '/login']

for (const route of ROUTES) {
  test(`visual ${route}`, async ({ page }) => {
    await page.goto(route)
    await expect(page).toHaveScreenshot(`${route.replace(/\W+/g, '_') || 'home'}.png`)
  })
}
