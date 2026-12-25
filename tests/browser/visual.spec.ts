import { receipt, sample, second } from '../data.ts'
import { expect, test } from './page.ts'

test('the built panel remains usable with host styles, keyboard and dark mode', async ({
  site,
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1360, height: 960 })
  await page.clock.setFixedTime('2026-08-10T10:30:00-04:00')
  site.source.detail.notices[0]!.appointmentDateTime = '2026-08-20T14:00:00Z'
  site.source.detail.evidenceRequests[0]!.expirationDate = '2026-09-09'
  site.source.status.statusText =
    'We are reviewing your application. We will notify you if we need additional information.'
  const work = sample(second)
  Object.assign(work.detail, {
    formType: 'I-765',
    formName: 'Application for Employment Authorization',
    notices: [],
    evidenceRequests: [],
  })
  Object.assign(work.status, {
    formType: 'I-765',
    statusTitle: 'Card Was Produced',
    jurisdiction: 'NSC',
    jurisdictionDescription: 'Nebraska Service Center',
    currentActionCodeDate: '2026-08-09',
  })
  const third = 'IOE0000000003'
  const travel = sample(third)
  Object.assign(travel.detail, {
    formType: 'I-131',
    formName: 'Application for Travel Documents',
    notices: [],
    evidenceRequests: [],
  })
  Object.assign(travel.status, {
    formType: 'I-131',
    statusTitle: 'Case Was Received',
    jurisdiction: 'TSC',
    jurisdictionDescription: 'Texas Service Center',
    currentActionCodeDate: '2026-06-18',
  })
  site.additional.set(second, work)
  site.additional.set(third, travel)
  site.source.documents[0]!.fileName = 'Appointment.pdf'
  site.source.documents[0]!.type = 'Appointment Scheduled'
  await site.open()
  await site.add(second, 'Work authorization')
  await expect(site.button('Refresh')).toBeEnabled()
  work.status.statusTitle = 'Card Was Mailed to Me'
  await site.button('Refresh').click()
  await expect(site.button('Mark seen (1)')).toBeVisible()
  await page.clock.setFixedTime('2026-08-10T10:31:00-04:00')
  await site.add(third, 'Travel document')
  await expect(site.button('Refresh')).toBeEnabled()
  await page.clock.setFixedTime('2026-08-10T10:32:00-04:00')
  await site.add(receipt, 'Adjustment of status')
  const dialog = site.ui.getByRole('dialog')
  await expect(site.button('Refresh')).toBeEnabled()
  await expect(site.ui.locator('.case-heading .office-name')).toHaveText('National Benefits Center')
  await expect(site.ui.locator('.case-heading .office-badge')).toHaveText('NBC')
  await expect(site.button('Remove')).toHaveCSS('font-size', '13px')
  const take = async (name: string) => {
    await page.mouse.move(0, 0)
    if (process.env.CASELEDGER_SCREENSHOTS && browserName === 'chromium')
      await dialog.screenshot({ animations: 'disabled', path: `docs/screenshots/${name}.png` })
  }
  await take('case')
  site.source.documents[0]!.contentId = 'sample-revision'
  site.source.documents[0]!.createDate = '2026-08-07'
  site.source.documents[0]!.type = 'Updated appointment notice'
  await site.button('Refresh').click()
  await expect(site.button('Mark seen (1)')).toBeVisible()
  await site.button('Documents').click()
  await expect(site.ui.getByText('Content ID changed')).toBeVisible()
  await take('documents')
  await site.button('Mark seen (1)').click()
  await expect(site.button('Mark seen (1)')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  await page.keyboard.press('Alt+u')
  await expect(dialog).toBeVisible()
  await site.ui.locator('aside').getByRole('button', { name: 'All cases' }).click()
  await expect(site.ui.getByText('Review evidence request')).toBeVisible()
  await take('overview')
  await site.button('Unread 1').click()
  await expect(site.ui.locator('.overviewrow')).toHaveCount(1)
  await expect(site.ui.locator('.overviewrow')).toContainText('Work authorization')
  await site.button('All').click()
  await expect(site.ui.locator('.overviewrow')).toHaveCount(3)
  await page.mouse.move(0, 0)
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(dialog).toHaveCSS('color-scheme', 'dark')
  await expect(dialog).toHaveCSS('background-color', 'rgb(9, 9, 11)')
  await take('dark')
  await page.setViewportSize({ width: 390, height: 780 })
  await expect(site.ui.locator('.alertrow').first()).toHaveCSS(
    'background-color',
    'rgb(24, 24, 27)',
  )
  await take('mobile')
  await site.ui.locator('.alertrow').first().click()
  await take('mobile-case')
  const main = site.ui.locator('main')
  const header = site.ui.locator('header')
  const footer = site.ui.locator('footer')
  for (const width of [320, 375, 430, 768, 1024]) {
    await page.setViewportSize({ width, height: 740 })
    expect(await main.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
    expect(await header.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
    expect(await footer.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  }
  site.codes = { status: 404, detail: 404, documents: 404 }
  await page.setViewportSize({ width: 375, height: 780 })
  await site.add('IOE0000000004')
  await expect(site.button('Retry')).toBeEnabled()
  await expect(site.button('Remove')).toBeInViewport()
  await take('unavailable')
})

test('appearance follows the system until overridden and also applies to portal badges', async ({
  site,
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1360, height: 960 })
  await page.emulateMedia({ colorScheme: 'light' })
  site.pageReceipts = [receipt]
  await site.open()
  await expect(site.ui.locator('.overviewrow .office-badge')).toHaveText('NBC')
  await site.button('Settings').click()
  const dialog = site.ui.getByRole('dialog')
  const appearance = site.ui.getByLabel('Appearance')
  const badge = page.locator('main [data-caseledger-office] span')
  const check = async (scheme: 'light' | 'dark') => {
    await expect(dialog).toHaveCSS('color-scheme', scheme)
    await expect(badge).toHaveCSS('color-scheme', scheme)
    await expect(site.ui.locator('.case-link .office-badge')).toHaveCSS(
      'background-color',
      await badge.evaluate((n) => getComputedStyle(n).backgroundColor),
    )
  }
  await check('light')
  if (process.env.CASELEDGER_SCREENSHOTS && browserName === 'chromium') {
    await page.mouse.move(0, 0)
    await dialog.screenshot({ animations: 'disabled', path: 'docs/screenshots/settings.png' })
  }
  await page.emulateMedia({ colorScheme: 'dark' })
  await check('dark')
  await appearance.selectOption('light')
  await check('light')
  await site.open()
  await site.button('Settings').click()
  await expect(appearance).toHaveValue('light')
  await check('light')
  await page.emulateMedia({ colorScheme: 'light' })
  await appearance.selectOption('dark')
  await check('dark')
  await page.setViewportSize({ width: 320, height: 740 })
  await site.ui.getByLabel('Language').selectOption('es')
  await expect(site.ui.getByText('Preferencias', { exact: true })).toBeVisible()
  const main = site.ui.locator('main')
  expect(await main.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  await site.ui.getByRole('switch', { name: 'Modo privado' }).check()
  await expect(badge).toHaveCount(0)
})

test('scroll stays inside the dialog across views and the page unlocks on close or sign-out', async ({
  site,
  page,
}) => {
  await page.setViewportSize({ width: 1200, height: 640 })
  site.pageReceipts = [receipt]
  site.source.detail.events = Array.from({ length: 20 }, (_, i) => ({
    ...site.source.detail.events[0]!,
    eventId: `test-${i}`,
  }))
  site.source.detail.notices = Array.from({ length: 12 }, (_, i) => ({
    ...site.source.detail.notices[0]!,
    letterId: `notice-${i}`,
  }))
  await site.start()
  await page.evaluate(() => {
    document.body.style.minHeight = '3400px'
    document.documentElement.style.overflowY = 'auto'
    window.scrollTo(0, 210)
  })
  const root = page.locator('html')
  const main = site.ui.locator('main')
  const wheel = async (selector: string, delta: number) => {
    await site.ui.locator(selector).hover({ position: { x: 20, y: 30 } })
    await page.mouse.wheel(0, delta)
  }
  const check = async () => {
    await expect(root).toHaveCSS('overflow-y', 'hidden')
    await expect.poll(() => main.evaluate((n) => n.scrollTop)).toBe(0)
    await wheel('main', 330)
    await expect.poll(() => main.evaluate((n) => n.scrollTop)).toBeGreaterThan(0)
    await wheel('header', 450)
    await wheel('main', -10000)
    await expect.poll(() => main.evaluate((n) => n.scrollTop)).toBe(0)
    expect(await page.evaluate(() => window.scrollY)).toBe(210)
    await expect(site.ui.getByRole('dialog')).toBeVisible()
  }
  await site.button('CaseLedger').click()
  await expect(site.ui.locator('.alertrow').first()).toBeVisible()
  await check()
  await site.ui.locator('.case-link').click()
  await check()
  await site.button('Timeline').click()
  await check()
  await page.keyboard.press('Escape')
  await expect(root).toHaveCSS('overflow-y', 'auto')
  expect(await page.evaluate(() => window.scrollY)).toBe(210)
  await page.mouse.wheel(0, 140)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(210)
  await site.button('CaseLedger').click()
  await expect(root).toHaveCSS('overflow-y', 'hidden')
  await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="#logout"]')?.click())
  await expect(root).toHaveCSS('overflow-y', 'auto')
})
