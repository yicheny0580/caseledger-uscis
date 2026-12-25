import { receipt, sample, second } from '../data.ts'
import { expect, test } from './page.ts'

test('each receipt shows its office only in dedicated receipt slots, never inside status prose or document filenames', async ({
  site,
}) => {
  const work = sample(second)
  work.status.jurisdiction = 'NSC'
  work.status.jurisdictionDescription = 'Nebraska Service Center'
  site.additional.set(second, work)
  site.pageReceipts = [receipt, second]
  site.source.status.statusText = `Your case ${receipt} is linked to ${second.replace('IOE', 'IOE ')}.`
  const filename = `PRIVATE_FILENAME_${receipt}_notice.pdf`
  site.source.documents[0]!.fileName = filename
  await site.open()
  await expect(site.ui.locator('.overviewrow')).toHaveCount(2)
  await expect(site.button('Refresh all')).toBeEnabled()
  for (const [number, code, name] of [
    [receipt, 'NBC', 'National Benefits Center'],
    [second, 'NSC', 'Nebraska Service Center'],
  ] as const) {
    const row = site.ui.locator('.overviewrow').filter({ hasText: number })
    await expect(row.locator('.office-badge')).toHaveText(code)
    await expect(row.locator('.office-name')).toHaveText(name)
    await expect(
      site.ui.locator('.case-link').filter({ hasText: number }).locator('.office-badge'),
    ).toHaveText(code)
    await expect(
      site.ui.locator('.alertrow').filter({ hasText: number }).first().locator('.office-badge'),
    ).toHaveText(code)
  }
  await site.ui.locator('.overviewrow').filter({ hasText: receipt }).click()
  const header = site.ui.locator('.case-heading .office-badge')
  await expect(header).toHaveAccessibleName('Reported office · National Benefits Center (NBC)')
  await expect(site.ui.locator('.status > p .office-badge')).toHaveCount(0)
  await expect(site.ui.locator('.status > p')).toContainText(receipt)
  await site.button('Timeline').click()
  await expect(header).toHaveText('NBC')
  const documentEntry = site.ui.locator('li[data-kind=document]')
  await documentEntry.locator('summary').click()
  await expect(documentEntry.locator('dd .office-badge')).toHaveCount(0)
  await expect(documentEntry.locator('dl')).toContainText(filename)
  await site.button('Documents').click()
  await expect(header).toHaveText('NBC')
  await expect(site.ui.locator('.doc-info .office-badge')).toHaveCount(0)
  await expect(site.ui.locator('.doc-info code').first()).toHaveText(filename)
  await site.button('Source data').click()
  await expect(header).toHaveText('NBC')
  await expect(site.ui.locator('pre .office-badge')).toHaveCount(0)
  await site.button('Edit').click()
  const editor = site.ui.locator('.receipt-edit .office-badge')
  await expect(editor).toHaveText('NBC')
  await site.ui.getByLabel('Receipt number').fill(second)
  await expect(editor).toHaveText('NSC')
  await site.ui.getByLabel('Receipt number').fill('IOE0000000003')
  await expect(editor).toHaveText('Office —')
  expect(site.calls).toHaveLength(7)
})

test('account labels survive card replacement, stop on sign-out and respect privacy without new requests', async ({
  site,
  page,
}) => {
  site.pageReceipts = [receipt]
  await site.start()
  const badge = page.locator('main [data-caseledger-office]')
  await expect(badge).toHaveAttribute(
    'title',
    'CaseLedger · Reported office · National Benefits Center (NBC)',
  )
  await expect(badge.locator('span')).toHaveText('NBC')
  await page.evaluate((number) => {
    const card = document.createElement('p')
    const link = document.createElement('a')
    link.textContent = number
    link.href = '#case'
    card.append(link)
    const unknown = document.createElement('p')
    unknown.textContent = 'IOE0000000042'
    document.querySelector('main')?.append(unknown)
    document.querySelector('main p')?.replaceWith(card)
  }, receipt)
  await expect(page.locator('main p a + [data-caseledger-office]')).toHaveCount(1)
  expect(await page.locator('main p').first().textContent()).toBe(receipt)
  await site.button('CaseLedger').click()
  await site.button('Settings').click()
  await site.ui.getByLabel('Auto-add cases').uncheck()
  const privacy = site.ui.getByLabel('Privacy mode')
  await privacy.check()
  await expect(badge).toHaveCount(0)
  await expect(site.ui.locator('.office-badge')).toHaveCount(0)
  await privacy.uncheck()
  await expect(badge.locator('span')).toHaveText('NBC')
  await site.ui.getByLabel('Language').selectOption('es')
  await expect(badge).toHaveAttribute('title', /Oficina indicada/)
  await page.evaluate(() => document.querySelector<HTMLAnchorElement>('a[href="#logout"]')?.click())
  await expect(badge).toHaveCount(0)
  await expect(site.ui).toHaveCount(0)
  expect(site.calls).toHaveLength(4)
})

test('office changes refresh both views and missing data cannot imply a current office', async ({
  site,
  page,
}) => {
  site.pageReceipts = [receipt]
  await site.open()
  const badge = site.ui.locator('.overviewrow .office-badge')
  const native = page.locator('main [data-caseledger-office] span')
  await expect(badge).toHaveText('NBC')
  const check = async (code: string) => {
    await site.button('Refresh all').click()
    await expect(site.button('Refresh all')).toBeEnabled()
    await expect(badge).toHaveText(code)
    await expect(native).toHaveText(code)
  }
  site.source.status.jurisdiction = 'SSC'
  site.source.status.jurisdictionDescription = 'Texas Service Center'
  site.codes.documents = 503
  await check('SSC')
  await expect(badge).toHaveAccessibleName('Reported office · Texas Service Center (SSC)')
  await expect(site.ui.locator('.overviewrow .office-name')).toHaveText('Texas Service Center')
  site.codes = { status: 503 }
  await check('Last known SSC')
  site.codes = {}
  site.status = {
    data: { ...site.source.status, jurisdiction: null, jurisdictionDescription: null },
  }
  await check('Last known SSC')
  site.status = {
    data: { ...site.source.status, jurisdiction: 'NSC', jurisdictionDescription: null },
  }
  await check('NSC')
  await expect(site.ui.locator('.overviewrow .office-name')).toHaveCount(0)
  await site.ui.locator('.overviewrow').click()
  await site.ui.locator('main').getByRole('button', { name: 'Archive', exact: true }).click()
  await site.ui.locator('aside').getByRole('button', { name: 'Archive', exact: true }).click()
  await expect(badge).toHaveText('Last known NSC')
  await expect(native).toHaveText('Last known NSC')
  await site.ui.locator('.overviewrow').click()
  await site.remove()
  await expect(native).toHaveCount(0)
})

test('name-only and unreported offices fit on a narrow phone without inventing a code', async ({
  site,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 })
  const name = 'A Very Long Office Name With Multiple Words'
  site.status = {
    data: { ...site.source.status, jurisdiction: null, jurisdictionDescription: name },
  }
  site.pageReceipts = [receipt]
  await site.open()
  const row = site.ui.locator('.overviewrow')
  const panel = site.ui.locator('main')
  await expect(row.locator('.office-badge')).toHaveText(name)
  await expect(row.locator('.office-name')).toHaveCount(0)
  expect(await panel.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  await row.click()
  await expect(panel.locator('.case-heading .office-badge')).toHaveText(name)
  expect(await panel.evaluate((n) => n.scrollWidth <= n.clientWidth)).toBe(true)
  site.status = undefined
  site.codes.status = 404
  await site.add(second)
  await expect(site.button('Retry')).toBeEnabled()
  await expect(panel.locator('.case-heading .office-badge')).toHaveText('Office —')
  await expect(panel.locator('.case-heading .office-badge')).toHaveAccessibleName(
    'Office not reported',
  )
})
