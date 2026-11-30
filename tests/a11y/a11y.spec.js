import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const ROUTES = ['/', '/login']

for (const route of ROUTES) {
  test(`a11y ${route} has no WCAG violations`, async ({ page }) => {
    await page.goto(route)
    if (route === '/') {
      await page.locator('.splash-screen').waitFor({ state: 'detached', timeout: 15000 })
    }
    await page.addStyleTag({
      content: `
        *, *::before, *::after { animation: none !important; transition: none !important; }
        .scroll-hidden, .page-hidden { opacity: 1 !important; visibility: visible !important; }
      `
    })
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([])
  })
}
