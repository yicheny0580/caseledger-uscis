import { receipt, second } from '../data.ts'
import { expect, test } from './page.ts'

test('shows both versions, preserves them across reload and distinguishes outages from missing entries', async ({
  site,
}) => {
  await site.open()
  site.source.documents[0]!.fileName = 'Notice.pdf'
  await site.add()
  await expect(site.button('Refresh')).toBeEnabled()
  Object.assign(site.source.documents[0]!, {
    contentId: 'new-id',
    type: 'Corrected notice',
    createDate: '2026-09-09',
  })
  await site.button('Refresh').click()
  await site.button('Mark seen (1)').click()
  await expect(site.button('Mark seen (1)')).toHaveCount(0)
  await site.open()
  await site.ui.locator('.case-link').click()
  await site.button('Documents').click()
  const history = site.ui.locator('.revision')
  await expect(history).toHaveCount(1)
  await expect(history).toContainText('Content ID changed')
  const versions = history.locator('.doc-info')
  await expect(versions.first()).toContainText('Account Acceptance Notice')
  await expect(versions.last()).toContainText('Corrected notice')
  await versions.first().getByText('Content ID').click()
  await expect(versions.first().getByText('test-file')).toBeVisible()
  site.codes = { documents: 503, detail: 503 }
  await site.button('Refresh').click()
  await expect(site.button('Retry')).toBeEnabled()
  await expect(history).toHaveCount(1)
  await expect(site.ui.getByText('No longer listed')).toHaveCount(0)
  site.source.documents = []
  site.source.detail.notices = []
  site.codes = {}
  await site.button('Retry').click()
  await expect(site.button('Mark seen (2)')).toBeVisible()
  await expect(history).toHaveCount(2)
  await expect(history.first()).toContainText('No longer listed')
  await site.button('Timeline').click()
  await expect(site.ui.getByText('Document no longer listed')).toBeVisible()
  await expect(site.ui.getByText('Notice no longer listed')).toBeVisible()
  await expect(site.ui.locator('main')).not.toContainText(/canceled|cancelled/i)
  await site.button('Settings').click()
  await site.ui.getByLabel('Privacy mode').check()
  await expect(site.ui.locator('.case-link')).not.toContainText(receipt)
  await site.ui.locator('.case-link').click()
  await site.button('Documents').click()
  await expect(site.ui.locator('main')).not.toContainText(
    /new-id|test-file|Notice.pdf|Corrected notice/,
  )
})

test('timeline shows individual first observations across a reload and backdated events', async ({
  site,
  page,
}) => {
  await page.clock.setFixedTime('2026-12-01T14:00:00Z')
  await site.open()
  await site.add()
  await expect(site.button('Refresh')).toBeEnabled()
  const a = site.source.detail.events[0]!
  site.source.detail.events.unshift({
    ...a,
    eventId: 'other',
    eventCode: 'NEW0',
    eventTimestamp: '2026-05-11T20:00:00Z',
  })
  await page.clock.setFixedTime('2026-12-03T14:00:00Z')
  await site.button('Refresh').click()
  await expect(site.button('Mark seen (1)')).toBeVisible()
  await site.open()
  await site.ui.locator('.case-link').click()
  await site.button('Timeline').click()
  const events = site.ui.locator('.timeline li').filter({ hasText: 'First seen by CaseLedger' })
  await expect(events).toHaveCount(2)
  await expect(events.filter({ hasText: 'FTA0' })).toContainText(
    'First seen by CaseLedger Dec 1, 2026',
  )
  await expect(events.filter({ hasText: 'NEW0' })).toContainText(
    'First seen by CaseLedger Dec 3, 2026',
  )
  await expect(events.filter({ hasText: 'NEW0' })).toContainText('May 11, 2026')
})

test('jumps to a unique notice, links only to USPS, and hides links in privacy mode', async ({
  site,
}) => {
  const tracking = '9400000000000000000000'
  const notice = site.source.detail.notices[0]!
  notice.letterId = site.source.detail.evidenceRequests[0]!.noticeId
  Object.assign(notice, { noticeText: `Your tracking number is ${tracking}.` })
  await site.open()
  await site.add()
  const openNotice = site.button('View matching notice')
  await openNotice.click()
  await expect(site.ui.locator('.notice-card')).toBeFocused()
  const link = site.ui.getByRole('link', { name: 'Track with USPS' })
  await expect(link).toHaveAttribute(
    'href',
    `https://tools.usps.com/go/TrackConfirmAction?tLabels=${tracking}`,
  )
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  await expect(link).toHaveAttribute('referrerpolicy', 'no-referrer')
  site.source.detail.notices.push({ ...notice })
  await site.button('Refresh').click()
  await expect(site.button('Refresh')).toBeEnabled()
  await expect(openNotice).toHaveCount(0)
  site.source.detail.notices = []
  site.source.status.statusText = `Your tracking number is ${tracking}.`
  await site.button('Refresh').click()
  await expect(link).toHaveCount(1)
  await site.button('Settings').click()
  await site.ui.getByLabel('Privacy mode').check()
  await expect(site.ui.locator('.case-link')).not.toContainText(receipt)
  await site.ui.locator('.case-link').click()
  await expect(link).toHaveCount(0)
  await expect(site.ui.locator('main')).not.toContainText(tracking)
})

test('group filter limits reminders and cases, with saved inquiry dates and a cleared filter', async ({
  site,
  page,
}) => {
  await page.clock.setFixedTime('2026-12-05T14:00:00Z')
  await site.open()
  await site.add(receipt, 'Case A')
  await site.button('Edit').click()
  await site.ui.getByLabel('Group', { exact: true }).fill('Family')
  await site.ui.getByLabel('Inquiry reminder').fill('2026-12-05')
  await site.button('Save changes').click()
  await site.add(second, 'Case B')
  await expect(site.button('Refresh')).toBeEnabled()
  await site.button('Edit').click()
  await site.ui.getByLabel('Group', { exact: true }).fill('Employment')
  await site.ui.getByLabel('Inquiry reminder').fill('2026-12-06')
  await site.button('Save changes').click()
  await expect(site.ui.locator('main')).toContainText('Dec 6, 2026')
  await site.open()
  const filters = site.ui.getByLabel('Filter group')
  const visible = site.ui.locator('.overviewrow')
  const reminders = site.ui.getByText('Review inquiry date', { exact: true })
  await expect(visible).toHaveCount(2)
  await expect(reminders).toHaveCount(1)
  await filters.selectOption('Employment')
  await expect(visible).toHaveCount(1)
  await expect(visible).toContainText(second)
  await expect(reminders).toHaveCount(0)
  await filters.selectOption('Family')
  await expect(visible).toContainText(receipt)
  await reminders.click()
  await expect(site.ui.locator('main')).toContainText('Dec 5, 2026')
  await filters.selectOption('')
  await expect(visible).toHaveCount(2)
})
