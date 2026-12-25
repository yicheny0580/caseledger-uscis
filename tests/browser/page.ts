import { test as base, expect, type Page } from '@playwright/test'
import { receipt, sample } from '../data.ts'

export const url = 'https://my.uscis.gov/account/applicant'
export const test = base.extend<{ site: Site }>({
  site: async ({ page }, use) => {
    const site = new Site(page)
    await site.install()
    await use(site)
    expect(site.unexpected).toEqual([])
  },
})
export { expect }
export class Site {
  page: Page
  constructor(page: Page) {
    this.page = page
  }
  unexpected: string[] = []
  calls: string[] = []
  pageReceipts: string[] = []
  listedReceipts: string[] = []
  signedIn = true
  source = sample()
  additional = new Map<string, ReturnType<typeof sample>>()
  codes: Partial<Record<keyof ReturnType<typeof sample>, number>> = {}
  status?: unknown
  delay: Promise<void> | undefined
  async install() {
    const page = this.page
    page.on('pageerror', (error) => this.unexpected.push(error.message))
    await page.context().route('**/*', async (route) => {
      const req = route.request()
      const requestUrl = req.url()
      const path = new URL(requestUrl).pathname
      if (requestUrl === url)
        return route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html lang="en"><head><title>Mock account</title><style>button {font-size:48px}body{font:18px system-ui;padding:40px;color:#1e3040} header{border-bottom:3px solid #173b59;padding:20px 0}</style></head><body><header>Test account · PRIVATE PAGE CONTENT</header><main><h1>Your cases</h1>
            ${this.pageReceipts.map((n) => `<p>Receipt # <span>${n}</span></p>`).join('')}
            <p>Example IOE0000000009</p><p hidden>Receipt # IOE0000000008</p>
            <a href="#logout" onclick="event.preventDefault()">Sign out</a></main></body></html>`,
        })
      if (
        req.method() !== 'GET' ||
        !requestUrl.startsWith('https://my.uscis.gov/account/case-service/api/')
      ) {
        this.unexpected.push(requestUrl)
        return route.abort()
      }
      this.calls.push(path)
      if (!this.signedIn) return route.fulfill({ status: 401 })
      if (path.endsWith('/cases'))
        return route.fulfill({
          json: { data: this.listedReceipts.map((receiptNumber) => ({ receiptNumber })) },
        })
      const key = path.includes('/case_status/')
        ? 'status'
        : path.endsWith('/documents')
          ? 'documents'
          : 'detail'
      if (this.delay) await this.delay
      if (this.codes[key]) return route.fulfill({ status: this.codes[key] })
      const match = path.match(/([A-Z]{3}[\d*]{10})(?:\/documents)?$/)
      if (!match) {
        this.unexpected.push(path)
        return route.abort()
      }
      const payload =
        match[1] === receipt
          ? this.source
          : (this.additional.get(match[1] ?? '') ?? sample(match[1]))
      return route.fulfill({
        json: key === 'status' && this.status ? this.status : { data: payload[key] },
      })
    })
  }
  async start() {
    await this.page.goto(url)
    await this.page.addScriptTag({ path: 'dist/caseledger.user.js' })
    await expect.poll(() => this.calls.length).toBeGreaterThan(0)
  }
  get ui() {
    return this.page.locator('#caseledger')
  }
  button(name: string) {
    return this.ui.getByRole('button', { name, exact: true })
  }
  async open() {
    await this.start()
    await this.button('CaseLedger').click()
  }
  async add(number = receipt, nickname = '') {
    await this.button('Add case').click()
    await this.ui.getByLabel('Receipt number').fill(number)
    if (nickname) {
      await this.ui.locator('.personal summary').click()
      await this.ui.getByLabel('Nickname').fill(nickname)
    }
    await this.button('Save case').click()
    await expect(this.button('Remove')).toBeVisible()
  }
  async remove() {
    await this.button('Remove').click()
    await this.button('Remove case').click()
  }
}
