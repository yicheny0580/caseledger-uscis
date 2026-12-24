import { readFile } from 'node:fs/promises'
import { receipt } from '../data.ts'
import { expect, test } from './page.ts'

const other = 'ABC*000000009'

test('masked and full multi-case JSON exports use the selected scope', async ({ site, page }) => {
  await site.open()
  await site.add(receipt, 'PRIVATE ALIAS')
  await expect(site.button('Refresh')).toBeEnabled()
  await site.add(other)
  await expect(site.button('Refresh')).toBeEnabled()
  await site.button('Print & export').click()
  const download = async () => {
    const pending = page.waitForEvent('download')
    await site.button('Download JSON').click()
    return readFile(await (await pending).path(), 'utf8')
  }
  await site.ui.getByLabel('Include all cases').check()
  const badges = site.ui.locator('.preview h4 .office-badge')
  await expect(badges).toHaveCount(0)
  const masked = await download()
  expect(JSON.parse(masked)).toHaveLength(2)
  expect(masked).not.toContain('PRIVATE')
  expect(masked).not.toContain(receipt)
  expect(masked).not.toContain(other)
  await site.ui.getByLabel('Include private case data').check()
  await expect(badges).toHaveText(['NBC', 'NBC'])
  const full = await download()
  expect(full).toContain('PRIVATE ALIAS')
  expect(full).toContain('PRIVATE-FILENAME')
  expect(full).toContain(receipt)
  expect(full).toContain(other)
  await site.ui.getByLabel('Include all cases').uncheck()
  await expect(badges).toHaveCount(1)
  const one = await download()
  expect(one).not.toContain(receipt)
  expect(one).toContain(other)
})

test('printed PDF contains the masked summary and excludes the host document and personal text', async ({
  site,
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Chromium exposes the PDF print engine')
  await site.open()
  await site.add(receipt, 'PRIVATE ALIAS')
  await expect(site.button('Refresh')).toBeEnabled()
  await site.button('Print & export').click()
  // Keep the real print document open after Chrome dismisses its headless dialog.
  await page.evaluate(() => {
    const open = window.open.bind(window)
    window.open = (...args) => {
      const popup = open(...args)
      if (popup) popup.close = () => {}
      return popup
    }
  })
  const popup = page.waitForEvent('popup')
  await site.button('Print / Save PDF').click()
  const report = await popup
  await expect(report.locator('body')).toContainText('Masked summary')
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const task = getDocument({ data: new Uint8Array(await report.pdf()), useSystemFonts: true })
  const pdf = await task.promise
  let text = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent()
    text += content.items.map((x) => ('str' in x ? x.str : '')).join('')
  }
  expect(text).toContain('Masked summary')
  expect(text).toContain('I-485')
  expect(text).not.toContain('PRIVATE')
  expect(text).not.toContain(receipt)
  await task.destroy()
})
