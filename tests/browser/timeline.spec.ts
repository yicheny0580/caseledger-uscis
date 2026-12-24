import { receipt } from '../data.ts'
import { expect, test } from './page.ts'

test('one ordered timeline keeps office changes, repeated events, revisions and source dates on reload', async ({
  site,
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1360, height: 960 })
  await page.clock.setFixedTime('2026-08-05T13:10:00Z')
  site.pageReceipts = [receipt]
  site.source.detail.notices = []
  site.source.detail.evidenceRequests = []
  const event = site.source.detail.events[0]!
  const same = { ...event, eventId: 'second-occurrence' }
  site.source.detail.events.push(same)
  const firstStatus = site.source.status.historicalCaseStatuses[0]!
  site.source.status.historicalCaseStatuses.push(
    { ...firstStatus },
    { ...firstStatus, statusTitle: '', statusTitleSpanish: '', actionCode: 'Z9' },
  )
  await site.open()
  await site.ui.locator('.overviewrow').click()
  await expect(site.button('Refresh')).toBeEnabled()
  await site.button('Timeline').click()
  const list = site.ui.locator('.timeline')
  const statuses = list.locator('li[data-kind="status"]')
  await expect(statuses).toHaveCount(4)
  await expect(statuses.filter({ hasText: 'Z9' })).toHaveCount(1)
  await expect(site.button('Offices 1')).toBeVisible()
  await expect(site.button('Events 2')).toBeVisible()
  await page.clock.setFixedTime('2026-08-07T18:16:00Z')
  site.source.status.jurisdiction = 'NSC'
  site.source.status.jurisdictionDescription = 'Nebraska Service Center'
  await site.button('Refresh').click()
  await expect(site.button('Mark seen (1)')).toBeVisible()
  await page.clock.setFixedTime('2026-08-10T14:30:00Z')
  site.source.detail.events[1] = { ...same, eventTimestamp: '2026-07-09T21:58:24.160Z' }
  site.source.detail.events.push({
    ...same,
    eventId: 'backdated',
    eventCode: 'NEW9',
    eventTimestamp: '2026-06-05',
    createdAtTimestamp: '2026-08-09T18:12:58Z',
  })
  site.source.detail.updatedAtTimestamp = '2026-08-09T18:12:58.111Z'
  await site.button('Refresh').click()
  await expect(site.button('Mark seen (4)')).toBeVisible()
  await site.open()
  await site.ui.locator('.case-link').click()
  await site.button('Timeline').click()
  await expect(list.locator('li[data-kind="office"]')).toHaveCount(2)
  await expect(list.locator('li[data-kind="event"]')).toHaveCount(3)
  await expect(list.locator('li .badge')).toHaveCount(4)
  await expect(list.locator('li').first()).toContainText('Observed · Aug 10')
  await expect(list.locator('li').first()).toContainText('Event revised')
  await expect(list.locator('li').first().locator('.timeline-value')).toContainText(
    'Event timestamp',
  )
  await expect(list).toContainText('National Benefits Center (NBC) → Nebraska Service Center (NSC)')
  const take = async (name: string) => {
    if (process.env.CASELENS_SCREENSHOTS && browserName === 'chromium') {
      await page.mouse.move(0, 0)
      await site.ui
        .getByRole('dialog')
        .screenshot({ animations: 'disabled', path: `docs/screenshots/${name}.png` })
    }
  }
  await take('timeline')
  await site.button('Changes 4').click()
  await expect(list.locator('li')).toHaveCount(4)
  const revision = list.locator('li').filter({ hasText: 'Event revised' })
  await revision.locator('summary').click()
  await expect(revision.locator('dl')).toContainText('second-occurrence')
  await expect(revision.locator('dl')).toContainText(
    '2026-07-09T21:58:24.159Z → 2026-07-09T21:58:24.160Z',
  )
  await site.button('Offices 2').click()
  const offices = list.locator('li')
  await expect(offices).toHaveCount(2)
  await expect(offices.first()).toContainText('Reported office changed')
  await expect(offices.first()).toContainText('Observed · Aug 7, 2026')
  await expect(offices.last()).toContainText('Observed · Aug 5, 2026')
  await expect(offices.last()).toContainText('National Benefits Center (NBC)')
  await site.button('Mark seen (4)').click()
  await expect(list.locator('.badge')).toHaveCount(0)
  await site.button('Refresh').click()
  await expect(site.button('Refresh')).toBeEnabled()
  await expect(site.button('Changes 4')).toBeVisible()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.setViewportSize({ width: 390, height: 780 })
  await take('offices')
  await site.button('Events 3').click()
  await expect(list.locator('li')).toHaveCount(3)
  await expect(list.locator('li code').filter({ hasText: 'FTA0' })).toHaveCount(2)
  const late = list.locator('li').last()
  await expect(late).toContainText('Jun 5, 2026')
  await expect(late).toContainText('Recorded Aug 9, 2026')
  await expect(late).toContainText('First seen by CaseLens Aug 10, 2026')
  await late.locator('summary').click()
  await expect(late.locator('dl')).toContainText('backdated')
  const main = site.ui.locator('main')
  for (const width of [320, 375, 430, 768]) {
    await page.setViewportSize({ width, height: 740 })
    expect(await main.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  }
  await site.button('Settings').click()
  await site.ui.getByLabel('Privacy mode').check()
  await site.ui.locator('aside').getByRole('button', { name: 'All cases' }).click()
  await site.ui.locator('.overviewrow').click()
  await site.button('Timeline').click()
  await expect(list.locator('li')).toHaveCount(4)
  await expect(list).not.toContainText(/NBC|NSC|NEW9|FTA0|occurrence|IOE0000000001|Nebraska/)
  await expect(list.locator('details')).toHaveCount(0)
})

test('a failed status check and an omitted jurisdiction preserve the last known code in Spanish', async ({
  site,
}) => {
  await site.open()
  await site.add()
  await expect(site.button('Refresh')).toBeEnabled()
  site.codes.status = 503
  await site.button('Refresh').click()
  await expect(site.button('Retry')).toBeEnabled()
  site.codes = {}
  site.status = {
    data: { ...site.source.status, jurisdiction: null, jurisdictionDescription: null },
  }
  await site.button('Retry').click()
  await expect(site.button('Refresh')).toBeEnabled()
  site.status = { data: { ...site.source.status, jurisdiction: 'ALT' } }
  await site.button('Refresh').click()
  await expect(site.button('Mark seen (1)')).toBeVisible()
  await site.button('Settings').click()
  await site.ui.getByLabel('Language').selectOption('es')
  await expect(site.ui.getByText('Preferencias', { exact: true })).toBeVisible()
  await site.ui.locator('aside .case-link').click()
  await site.button('Cronología').click()
  await site.button('Oficinas 2').click()
  const office = site.ui.locator('.timeline li').first()
  await expect(office).toContainText('Cambio de oficina indicada')
  await expect(office).toContainText(
    'National Benefits Center (NBC) → National Benefits Center (ALT)',
  )
})
