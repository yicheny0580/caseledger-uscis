import { receipt, second } from '../data.ts'
import { expect, test } from './page.ts'

test('failed receipt can be corrected, deleted and stays removed after reload', async ({
  site,
}) => {
  site.codes = { detail: 404, status: 404, documents: 404 }
  await site.open()
  await site.add()
  await expect(site.button('Retry')).toBeEnabled()
  await expect(site.ui.getByText(/Could not retrieve/)).toBeVisible()
  await site.ui.getByText('Check details', { exact: true }).click()
  await expect(site.ui.locator('.sources .fail')).toHaveCount(3)
  await site.button('Edit').click()
  await site.ui.getByLabel('Receipt number').fill(second)
  await site.ui.getByRole('checkbox').check()
  await site.button('Save changes').click()
  await expect(site.button('Retry')).toBeEnabled()
  await expect(site.ui.locator('main')).toContainText(second)
  await site.remove()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.open()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
})

test('partial outage preserves date precision and saved details', async ({ site }) => {
  await site.open()
  await site.add()
  await expect(site.ui.getByText('Time not supplied')).toBeVisible()
  site.codes.detail = 503
  await site.button('Refresh').click()
  await expect(site.button('Retry')).toBeEnabled()
  await expect(site.ui.getByText('Time not supplied')).toBeVisible()
  await expect(site.ui.getByText(/Saved values may be out of date/)).toBeVisible()
  await expect(site.ui.locator('main')).not.toContainText('12:00 AM')
})

test('sign-out clears an auto-added list larger than 25 and stops all queued requests', async ({
  site,
  page,
}) => {
  site.pageReceipts = Array.from(
    { length: 30 },
    (_, i) => `IOE${String(i + 100).padStart(10, '0')}`,
  )
  const hold = Promise.withResolvers<void>()
  site.delay = hold.promise
  await site.open()
  await expect(site.ui.locator('.overviewrow')).toHaveCount(30)
  await expect.poll(() => site.calls.length).toBe(2)
  const aborted = page.waitForEvent('requestfailed')
  await page.evaluate(() => {
    const late = document.createElement('p')
    late.textContent = 'Receipt # IOE0000000999'
    document.querySelector('main')?.append(late)
    document.querySelector('a')?.click()
  })
  await expect(site.ui).toHaveCount(0)
  hold.resolve()
  await aborted
  await page.keyboard.press('Alt+u')
  await expect(site.ui).toHaveCount(0)
  expect(site.calls.length).toBe(2)
})

test('delete during a pending request does not restore a receipt', async ({ site, page }) => {
  await site.open()
  const hold = Promise.withResolvers<void>()
  site.delay = hold.promise
  await site.add()
  await expect.poll(() => site.calls.length).toBe(2)
  const aborted = page.waitForEvent('requestfailed')
  await site.remove()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  hold.resolve()
  await aborted
  await site.open()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
})

test('initial auth failure, session expiry during refresh, and navigation clear the panel', async ({
  site,
  page,
}) => {
  site.signedIn = false
  site.pageReceipts = [second]
  await site.start()
  await expect(site.ui).toHaveCount(0)
  site.signedIn = true
  site.pageReceipts = []
  await site.open()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.add()
  await expect(site.button('Refresh')).toBeEnabled()
  site.signedIn = false
  await site.button('Refresh').click()
  await expect(site.ui).toHaveCount(0)
  await page.keyboard.press('Alt+u')
  await expect(site.ui).toHaveCount(0)
  site.signedIn = true
  await site.open()
  await page.evaluate(() => window.history.pushState({}, '', '/account/signout'))
  await expect(site.ui).toHaveCount(0)
})

test('same-title changes cause a private notification and remain unread across a reload', async ({
  site,
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'Notification', {
      value: class {
        static permission = 'granted'
        static requestPermission() {
          return Promise.resolve('granted')
        }
        constructor(name: string, options: NotificationOptions) {
          document.title = JSON.stringify([name, options.body])
        }
      },
    })
  })
  await site.open()
  await site.button('Settings').click()
  const box = site.ui.getByLabel('Desktop notification')
  await box.check()
  await expect(box).toBeChecked()
  await site.add()
  await expect(site.button('Refresh')).toBeEnabled()
  site.source.status.statusText = 'PRIVATE NEW WORDING'
  site.source.detail.actionRequired = true
  await site.button('Refresh').click()
  await expect(site.button('Mark seen (2)')).toBeVisible()
  await expect(page).toHaveTitle('["CaseLedger","A saved case changed."]')
  await site.open()
  await site.ui.locator('aside .case-link').click()
  await site.button('Refresh').click()
  await expect(site.button('Refresh')).toBeEnabled()
  await site.button('Timeline').click()
  await expect(site.ui.getByText('Status wording changed')).toBeVisible()
  await expect(site.ui.locator('main')).toContainText('PRIVATE NEW WORDING')
  await site.button('Mark seen (2)').click()
  await expect(site.button('Mark seen (2)')).toHaveCount(0)
  await site.open()
  await expect(site.ui.locator('.badge')).toHaveCount(0)
})

test('page discovery skips examples, narrow screen fits, archive and erase work', async ({
  site,
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 740 })
  site.pageReceipts = [receipt]
  await site.open()
  await expect(site.ui.locator('.overviewrow')).toHaveCount(1)
  await site.ui.locator('.overviewrow').click()
  await expect(site.button('Refresh')).toBeEnabled()
  expect(site.calls).toHaveLength(4)
  const main = site.ui.locator('main')
  expect(await main.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  await main.getByRole('button', { name: 'Archive', exact: true }).click()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.open()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.ui.locator('aside').getByRole('button', { name: 'Archive' }).click()
  await site.ui.locator('.overviewrow').click()
  await site.button('Restore').click()
  await expect(main.getByRole('heading', { name: 'No archived cases' })).toBeVisible()
  await site.button('Settings').click()
  await site.ui.getByLabel('Language').selectOption('es')
  await expect(main.getByRole('heading', { name: 'Preferencias' })).toBeVisible()
  await site.button('Borrar todo').click()
  await site.button('Borrar todo').click()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.open()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.button('Settings').click()
  await expect(site.ui.getByLabel('Auto-add cases')).not.toBeChecked()
  expect(site.calls).toHaveLength(6)
})

test('restoring a case cannot close settings opened before the write finishes', async ({
  site,
}) => {
  await site.open()
  await site.add()
  await expect(site.button('Refresh')).toBeEnabled()
  await site.ui.locator('main').getByRole('button', { name: 'Archive', exact: true }).click()
  await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  await site.button('Archive').click()
  await site.ui.locator('.overviewrow').click()
  const archivedCases = site.ui.locator('aside .case-link')
  await expect(archivedCases).toHaveCount(1)

  // Both clicks in one browser task guarantee IndexedDB can't finish between them.
  await site.button('Restore').evaluate((restore: HTMLButtonElement) => {
    const settings = restore
      .closest('dialog')!
      .querySelector<HTMLButtonElement>('[aria-label="Settings"]')!
    restore.click()
    settings.click()
  })
  await expect(archivedCases).toHaveCount(0)
  await expect(site.ui.getByRole('heading', { name: 'Settings' })).toBeVisible()
})

test('a published Case Status envelope gives bilingual status and dates without another API call', async ({
  site,
}) => {
  const receipt = 'EAC9999103403'
  site.codes = { detail: 404, documents: 404 }
  site.status = {
    case_status: {
      receiptNumber: receipt,
      formType: 'I-130',
      submittedDate: '09-05-2023 14:28:46',
      modifiedDate: '09-06-2023 14:28:46',
      current_case_status_text_en: 'Case Was Approved',
      current_case_status_desc_en: 'Approved on September 5.',
      current_case_status_text_es: 'Caso Fue Aprobado',
      current_case_status_desc_es: 'Aprobado el 5 de septiembre.',
      hist_case_status: [
        {
          date: '2023-08-28',
          completed_text_en: 'Application received',
          completed_text_es: 'Solicitud recibida',
        },
      ],
    },
  }
  await site.open()
  await site.add(receipt)
  await expect(site.ui.getByText('Case Was Approved')).toBeVisible()
  await expect(site.ui.locator('main')).toContainText('Sep 5, 2023')
  await site.ui.getByText('Español').click()
  await expect(site.ui.getByText(/Caso Fue Aprobado/)).toBeVisible()
  await site.button('Timeline').click()
  await expect(site.ui.getByRole('heading', { name: 'Application received' })).toBeVisible()
  expect(site.calls).toHaveLength(4)
})

test('untrusted response markup stays text and privacy mode conceals it everywhere', async ({
  site,
}) => {
  site.source.status.statusText = '<img src="https://example.invalid/bad"> PRIVATE RESPONSE'
  await site.open()
  await site.add('IOE0000000001', 'PRIVATE ALIAS')
  await expect(site.ui.getByText('PRIVATE RESPONSE')).toBeVisible()
  await expect(site.ui.locator('img')).toHaveCount(0)
  await site.button('Source data').click()
  await expect(site.ui.locator('pre').first()).toContainText('PRIVATE APPLICANT')
  await site.button('Settings').click()
  await site.ui.getByLabel('Privacy mode').check()
  await site.ui.locator('aside .case-link').click()
  for (const name of ['Overview', 'Timeline', 'Documents', 'Print & export']) {
    await site.button(name).click()
    await expect(site.ui.getByRole('dialog')).not.toContainText(/PRIVATE|IOE0000000001/)
  }
  await expect(site.ui.getByLabel('Include private case data')).toHaveCount(0)
})

for (const code of [401, 403]) {
  test(`a case-specific ${code} stops further receipt requests and keeps controls when signed in`, async ({
    site,
  }) => {
    await site.open()
    site.codes = { detail: code, status: code, documents: code }
    await site.add()
    await expect(site.button('Retry')).toBeEnabled()
    await expect(site.ui.getByText(/does not have access to this receipt/)).toBeVisible()
    expect(site.calls.filter((x) => x.endsWith('/cases'))).toHaveLength(2)
    expect(site.calls.some((x) => x.includes('/case_status/') || x.endsWith('/documents'))).toBe(
      false,
    )
    await site.remove()
    await expect(site.ui.getByText('Your case list is empty')).toBeVisible()
  })
}
