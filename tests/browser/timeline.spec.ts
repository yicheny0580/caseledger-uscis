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
  Object.assign(event, { jurisdiction: 'NBC' })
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
  await expect(list.locator('li[data-kind="office"]')).toHaveCount(0)
  await expect(list).not.toContainText('First reported office')
  await expect(list.locator('li[data-kind="event"]').first()).toContainText('Reported office · NBC')
  await site.button('Offices 0').click()
  await expect(site.ui.locator('.timeline-empty')).toHaveText('No office changes detected.')
  await expect(site.ui.locator('.case-heading .office-badge')).toHaveText('NBC')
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
  await expect(list.locator('li[data-kind="office"]')).toHaveCount(1)
  await expect(list.locator('li[data-kind="event"]')).toHaveCount(3)
  await expect(list.locator('li .badge')).toHaveCount(4)
  await expect(list.locator('li').first()).toContainText('Observed · Aug 10')
  await expect(list.locator('li').first()).toContainText('Event revised')
  await expect(list.locator('li').first().locator('.timeline-value')).toContainText(
    'Event timestamp',
  )
  await expect(list).toContainText('National Benefits Center (NBC) → Nebraska Service Center (NSC)')
  const take = async (name: string) => {
    if (process.env.CASELEDGER_SCREENSHOTS && browserName === 'chromium') {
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
  await site.button('Offices 1').click()
  const offices = list.locator('li')
  await expect(offices).toHaveCount(1)
  await expect(offices).toContainText('Reported office changed')
  await expect(offices).toContainText('Observed · Aug 7, 2026')
  await expect(offices).toContainText(
    'National Benefits Center (NBC) → Nebraska Service Center (NSC)',
  )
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
  const late = list.locator('li').first()
  await expect(late.locator('h4')).toContainText('NEW9')
  await expect(late.locator('.timeline-meta')).toContainText('Recorded · Aug 9, 2026')
  await expect(late.locator('[data-time=date]')).toContainText('Jun 5, 2026')
  await late.locator('summary').click()
  await expect(late.locator('details small')).toContainText('First seen by CaseLedger Aug 10, 2026')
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
  await site.button('Oficinas 1').click()
  const office = site.ui.locator('.timeline li')
  await expect(office).toHaveCount(1)
  await expect(office).toContainText('Cambio de oficina indicada')
  await expect(office).toContainText(
    'National Benefits Center (NBC) → National Benefits Center (ALT)',
  )
})

test('the latest record activity leads, identical times collapse and cross-day UTC is visible', async ({
  site,
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 1360, height: 960 })
  await page.clock.setFixedTime('2026-12-26T13:40:00Z')
  site.pageReceipts = [receipt]
  const original = '2026-12-07T18:20:00Z'
  const recorded = '2026-12-24T00:45:12.345Z'
  const revised = '2026-12-25T15:01:02Z'
  const event = {
    eventId: 'synthetic-first',
    eventTimestamp: original,
    eventCode: 'FTA0',
    createdAtTimestamp: original,
    updatedAtTimestamp: original,
  }
  site.source.detail.events = [
    event,
    {
      ...event,
      eventId: 'synthetic-created',
      createdAtTimestamp: recorded,
      updatedAtTimestamp: recorded,
    },
    { ...event, eventId: 'synthetic-revised', updatedAtTimestamp: revised },
  ]
  await site.open()
  await site.ui.locator('.overviewrow').click()
  await expect(site.button('Refresh')).toBeEnabled()
  await site.button('Timeline').click()
  const rows = site.ui.locator('.timeline li[data-kind=event]')
  await expect(rows).toHaveCount(3)
  await expect(rows.first().locator('.timeline-meta')).toContainText(
    'Record updated · Dec 25, 2026',
  )
  await site.button('Events 3').click()
  await expect(rows.locator('.timeline-type')).toHaveText(['Event', 'Event', 'Event'])
  await expect(rows.first().locator('[data-time=date]')).toContainText('Event time · Dec 7, 2026')
  const later = rows.nth(1)
  await expect(later.locator('.event-stamp')).toHaveCount(2)
  await expect(later.locator('.timeline-meta')).toContainText('Recorded and updated · Dec 23, 2026')
  await expect(later.locator('.utc-time')).toContainText(/Dec 24.*00:45:12 UTC/)
  await expect(later.locator('[data-time=date]')).toContainText('Dec 7, 2026')
  await expect(rows.last().locator('.event-stamp')).toHaveCount(1)
  await expect(rows.last().locator('.timeline-meta')).toContainText('Event time · Dec 7, 2026')
  if (process.env.CASELEDGER_SCREENSHOTS && browserName === 'chromium') {
    await page.mouse.move(0, 0)
    await site.ui
      .getByRole('dialog')
      .screenshot({ animations: 'disabled', path: 'docs/screenshots/events.png' })
  }
  await later.locator('summary').click()
  await expect(later.locator('dl')).toContainText('NIEM event code dictionary')
  await expect(later.locator('dl')).toContainText('synthetic-created')
  await expect(later.locator('dl')).toContainText(recorded)
  await expect(later.locator('details small')).toContainText('First seen by CaseLedger Dec 26')
  await page.setViewportSize({ width: 320, height: 740 })
  expect(await site.ui.locator('main').evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
})

test('share timeline previews neutral output, switches UTC and US time zones, copies safely, and hides in privacy mode', async ({
  site,
  page,
}) => {
  await page.clock.setFixedTime('2026-08-10T15:00:00Z')
  await page.addInitScript(() => {
    const writes: string[] = []
    ;(window as unknown as { __copied?: string[] }).__copied = writes
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          writes.push(text)
        },
      },
    })
  })
  site.source.detail.elisChannelType = 'Lockbox'
  site.source.detail.updatedAtTimestamp = '2026-08-09T20:45:00Z'
  await site.open()
  await site.add(receipt, 'PRIVATE ALIAS')
  await expect(site.button('Refresh')).toBeEnabled()
  site.source.status.jurisdiction = 'NSC'
  site.source.status.jurisdictionDescription = 'Nebraska Service Center'
  await site.button('Refresh').click()
  await expect(site.button('Refresh')).toBeEnabled()

  await site.button('Timeline').click()
  await site.button('Share timeline').click()
  const popover = site.ui.locator('.share-popover')
  const preview = site.ui.locator('.share-preview')
  await expect(popover).toBeVisible()
  await expect(preview).toContainText('Form I-485 · Lockbox')
  await expect(preview).toContainText('Last API update: 2026-08-09 20:45 UTC')
  await expect(preview).toContainText('API event [FTA0]: Database checks received')
  await expect(preview).toContainText(
    'Reported office changed: National Benefits Center (NBC) → Nebraska Service Center (NSC)',
  )
  await expect(preview).toContainText('API record updated (no status change)')
  await expect(preview).not.toContainText(/IOE0000000001|PRIVATE|CaseLedger|test-file|sample-event/)

  const zone = site.ui.getByLabel('Time zone')
  await zone.selectOption('America/New_York')
  await expect(preview).toContainText('Last API update: 2026-08-09 16:45 EDT')
  await zone.selectOption('America/Los_Angeles')
  await expect(preview).toContainText('Last API update: 2026-08-09 13:45 PDT')

  await site.button('Copy timeline').click()
  await expect(site.button('Copied')).toBeVisible()
  const copied = await page.evaluate(
    () => (window as unknown as { __copied?: string[] }).__copied ?? [],
  )
  expect(copied).toHaveLength(1)
  expect(copied[0]).toContain('Last API update: 2026-08-09 13:45 PDT')
  expect(copied[0]).not.toContain(receipt)

  await page.setViewportSize({ width: 320, height: 740 })
  expect(await site.ui.locator('main').evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  expect(await popover.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)

  // Escape closes only the share popover and keeps the main dialog open.
  await page.keyboard.press('Escape')
  await expect(popover).toHaveCount(0)
  await expect(site.ui.getByRole('dialog')).toBeVisible()

  // Clicking the backdrop closes the popover, and privacy mode hides sharing.
  await site.button('Share timeline').click()
  await expect(popover).toBeVisible()
  await site.ui.locator('.share-backdrop').click({ position: { x: 4, y: 4 } })
  await expect(popover).toHaveCount(0)

  await site.button('Share timeline').click()
  await expect(popover).toBeVisible()
  await site.button('Close share preview').click()
  await expect(popover).toHaveCount(0)

  await site.button('Hide private details').click()
  await expect(site.button('Share timeline')).toHaveCount(0)
})
