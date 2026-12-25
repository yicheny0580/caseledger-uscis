import { receipt, second } from '../data.ts'
import { expect, test } from './page.ts'

test('all listed and visible cases load once before opening, including late page content', async ({
  site,
  page,
}) => {
  const third = 'IOE0000000003'
  const fourth = 'IOE0000000004'
  site.listedReceipts = [receipt, second, 'invalid']
  site.pageReceipts = [second, 'ioe-0000000003', third]
  await site.start()
  await expect.poll(() => site.calls.length).toBe(10)
  await page.evaluate((n) => {
    const card = document.createElement('p')
    card.textContent = `Número de recibo: ${n}`
    document.querySelector('main')?.append(card)
  }, fourth)
  await expect.poll(() => site.calls.length).toBe(13)
  await site.button('CaseLedger').click()
  await expect(site.button('Refresh all')).toBeEnabled()
  const rows = site.ui.locator('.overviewrow')
  await expect(rows).toHaveCount(4)
  for (const n of [receipt, second, third, fourth]) {
    await expect(rows.filter({ hasText: n })).toHaveCount(1)
    expect(site.calls.filter((path) => path.includes(n))).toHaveLength(3)
  }
  await site.open()
  await expect(rows).toHaveCount(4)
  await expect(site.button('Refresh all')).toBeEnabled()
  expect(site.calls).toHaveLength(14)
})

test('a failed auto-added case stays removed on the page until explicitly added back', async ({
  site,
}) => {
  site.pageReceipts = [receipt]
  site.codes = { detail: 404, status: 404, documents: 404 }
  await site.open()
  await site.ui.locator('.overviewrow').click()
  await expect(site.button('Retry')).toBeEnabled()
  await site.remove()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  site.pageReceipts.push(second)
  site.codes = {}
  await site.open()
  await expect(site.ui.locator('.overviewrow')).toContainText(second)
  await expect(site.button('Refresh all')).toBeEnabled()
  expect(site.calls.filter((path) => path.includes(receipt))).toHaveLength(3)
  await site.button('Add case').click()
  await site.button(receipt).click()
  await site.button('Save case').click()
  await expect(site.button('Refresh')).toBeEnabled()
  await expect(site.ui.locator('.case-link')).toHaveCount(2)
  expect(site.calls.filter((path) => path.includes(receipt))).toHaveLength(6)
})

test('auto-add shows the queue and cancels work for a removed case before its first check', async ({
  site,
}) => {
  const hold = Promise.withResolvers<void>()
  site.delay = hold.promise
  site.pageReceipts = [receipt, second]
  await site.open()
  await expect(site.ui.getByRole('status')).toContainText('Checking cases with USCIS')
  const pending = site.ui.locator('.overviewrow').filter({ hasText: second })
  await expect(pending).toContainText('Checking…')
  await pending.click()
  await site.remove()
  await expect(site.ui.locator('.overviewrow')).toHaveCount(1)
  await expect.poll(() => site.calls.length).toBe(2)
  hold.resolve()
  await expect(site.button('Refresh all')).toBeEnabled()
  await expect(site.ui.getByRole('status')).toHaveCount(0)
  expect(site.calls.some((path) => path.includes(second))).toBe(false)
  expect(site.calls).toHaveLength(4)
})

test('opting out survives reload and switching back on picks up every existing case', async ({
  site,
}) => {
  await site.open()
  await site.button('Settings').click()
  const auto = site.ui.getByLabel('Auto-add cases')
  await expect(auto).toBeChecked()
  await auto.uncheck()
  await expect(auto).not.toBeChecked()
  await expect(auto).toHaveAccessibleDescription(/Auto-add is off/)
  site.pageReceipts = [receipt]
  site.listedReceipts = [second]
  await site.open()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.button('Add case').click()
  await expect(site.button(receipt)).toBeVisible()
  await expect(site.button(second)).toBeVisible()
  expect(site.calls).toHaveLength(2)
  await site.button('Settings').click()
  await auto.check()
  await expect(site.ui.locator('.case-link')).toHaveCount(2)
  await expect(site.button('Refresh all')).toBeEnabled()
  expect(site.calls).toHaveLength(8)
})

test('the manual form needs only a receipt and explains the optional fields', async ({
  site,
  page,
  browserName,
}) => {
  await site.open()
  await site.button('Add case').click()
  const form = site.ui.locator('form')
  await expect(form.locator('input:visible')).toHaveCount(1)
  await expect(form.getByLabel('Receipt number')).toHaveAccessibleDescription(
    /own signed-in account/,
  )
  await form.getByLabel('Receipt number').fill(receipt)
  await form.getByText('Labels & reminder').click()
  await expect(form.getByLabel('Nickname')).toHaveAccessibleDescription(/form number/)
  await expect(form.getByLabel('Group')).toHaveAccessibleDescription(/filter/)
  await expect(form.getByLabel('Inquiry reminder')).toHaveAccessibleDescription(/never sends/)
  if (process.env.CASELEDGER_SCREENSHOTS && browserName === 'chromium') {
    await page.mouse.move(0, 0)
    await site.ui
      .getByRole('dialog')
      .screenshot({ animations: 'disabled', path: 'docs/screenshots/optional.png' })
  }
  await page.setViewportSize({ width: 320, height: 740 })
  const main = site.ui.locator('main')
  expect(await main.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  await form.getByText('Labels & reminder').click()
  await site.button('Save case').click()
  await expect(site.button('Refresh')).toBeEnabled()
  expect(site.calls).toHaveLength(4)
})
