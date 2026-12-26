// The admin AI section for a demo visitor; the public site has no chat bubble. Run against the
// local dev server and the local database only.
import { expect, test } from '@playwright/test'

test('a demo visitor can explore the AI section and try the assistant', async ({ page }) => {
  await page.goto('admin/demo')
  await expect(page.getByRole('heading', { name: 'Өнөөдөр', exact: true })).toBeVisible({ timeout: 60_000 })
  await page.goto('admin/assistant')
  const tabs = page.getByRole('navigation', { name: 'AI туслахын хэсгүүд' })
  for (const name of [
    'Тойм',
    'Харилцан яриа',
    'Мэдлэг',
    'Тохиргоо',
    'Аналитик',
    'Үйл ажиллагаа',
    'Туршиж үзэх',
    'Асуудал',
  ])
    await expect(tabs.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible()
  await tabs.getByRole('link', { name: 'Мэдлэг' }).click()
  await expect(page.getByText('Баталгаажсан').first()).toBeVisible()
  await tabs.getByRole('link', { name: 'Туршиж үзэх' }).click()
  await page.getByLabel('Туршилтын мессеж').fill('gel budalt hed ve')
  await page.getByRole('button', { name: 'Илгээх' }).click()
  await expect(page.getByText(/200₮/).last()).toBeVisible({ timeout: 60_000 })
  await tabs.getByRole('link', { name: 'Харилцан яриа' }).click()
  // Contact details typed by customers stay hidden from demo visitors.
  await expect(page.getByText(/9988\s?7766/)).toHaveCount(0)
})

test('every AI section page fits a phone screen @mobile', async ({ page }) => {
  await page.goto('admin/demo')
  await expect(page.getByRole('heading', { name: 'Өнөөдөр', exact: true })).toBeVisible({ timeout: 60_000 })
  for (const path of ['', 'conversations', 'knowledge', 'settings', 'analytics', 'activity', 'try', 'problems']) {
    await page.goto(`admin/assistant${path ? `/${path}` : ''}`)
    await expect(page.getByRole('navigation', { name: 'AI туслахын хэсгүүд' })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, path || 'overview').toBeLessThanOrEqual(0)
  }
})
