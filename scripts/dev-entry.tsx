import { render } from 'preact'
import { origin } from '../src/services/uscis'
import { App } from '../src/ui/App'
import baseStyles from '../src/ui/styles/base.css'
import caseStyles from '../src/ui/styles/case.css'
import chromeStyles from '../src/ui/styles/chrome.css'
import formStyles from '../src/ui/styles/forms.css'
import responsiveStyles from '../src/ui/styles/responsive.css'
import timelineStyles from '../src/ui/styles/timeline.css'
import theme from '../src/ui/theme.css'
import {
  createMockCases,
  reviseFirstDocument,
  rotateOffice,
  triggerSilentUpdate,
} from './dev-fixtures'

const apiPrefix = `${origin}/account/case-service/api/`
const cases = createMockCases()
const originalFetch = window.fetch.bind(window)
let step = 0

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

window.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  if (!url.startsWith(apiPrefix)) return originalFetch(input, init)
  const path = url.slice(apiPrefix.length)
  if (path === 'cases') {
    return jsonResponse({ data: [...cases.keys()].map((receiptNumber) => ({ receiptNumber })) })
  }
  const match = /^(?:cases|case_status)\/([^/]+)(\/documents)?$/.exec(path)
  const receipt = match?.[1] ? decodeURIComponent(match[1]) : ''
  const item = cases.get(receipt)
  if (!item) return jsonResponse({ error: 'Not found' }, 404)
  if (item.statusCode && item.statusCode !== 200)
    return jsonResponse({ error: 'Simulated error' }, item.statusCode)
  if (path.startsWith('case_status/')) return jsonResponse({ data: item.status })
  if (path.endsWith('/documents')) return jsonResponse({ data: item.documents })
  return jsonResponse({ data: item.detail })
}

function mount() {
  const host = document.createElement('div')
  host.id = 'caseledger'
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = [
    theme,
    baseStyles,
    formStyles,
    chromeStyles,
    caseStyles,
    timelineStyles,
    responsiveStyles,
  ].join('\n')
  const panel = document.createElement('div')
  shadow.append(style, panel)
  document.body.append(host)

  const signOut = () => {
    render(null, panel)
    host.remove()
    log('Simulated sign-out: CaseLedger unmounted. Reload to remount.')
  }
  render(<App found={[...cases.keys()]} signOut={signOut} />, panel)

  if (new URLSearchParams(location.search).get('open') === '1') {
    queueMicrotask(() => {
      shadow.querySelector<HTMLButtonElement>('button.launcher')?.click()
    })
  }
}

function log(message: string) {
  const el = document.getElementById('dev-log')
  if (el) el.textContent = `${new Date().toLocaleTimeString()} — ${message}`
}

function wireToolbar() {
  const primary = cases.get('IOE0000000001')
  const travel = cases.get('IOE0000000003')
  if (!primary || !travel) return
  const byId = (id: string) => document.getElementById(id)

  byId('dev-transfer')?.addEventListener('click', () => {
    const next = rotateOffice(primary)
    log(`IOE0000000001 office → ${next}. Click Refresh in CaseLedger to see the change.`)
  })
  byId('dev-silent')?.addEventListener('click', () => {
    step += 1
    const iso = triggerSilentUpdate(primary, step)
    log(`IOE0000000001 silent update + backdated FTA0 at ${iso}. Click Refresh in CaseLedger.`)
  })
  byId('dev-doc')?.addEventListener('click', () => {
    step += 1
    const label = reviseFirstDocument(primary, step)
    log(`IOE0000000001 document revised → "${label}". Click Refresh in CaseLedger.`)
  })
  byId('dev-outage')?.addEventListener('click', () => {
    primary.statusCode = primary.statusCode === 503 ? 200 : 503
    log(`IOE0000000001 HTTP status → ${primary.statusCode}. Click Refresh in CaseLedger.`)
  })
  byId('dev-restricted')?.addEventListener('click', () => {
    travel.statusCode = travel.statusCode === 403 ? 200 : 403
    log(`IOE0000000003 HTTP status → ${travel.statusCode}. Click Refresh in CaseLedger.`)
  })
  byId('dev-reset')?.addEventListener('click', () => {
    const req = indexedDB.deleteDatabase('CaseLedger')
    req.onsuccess = () => location.reload()
    req.onerror = () => location.reload()
    req.onblocked = () => location.reload()
  })
}

function wireLiveReload() {
  const events = new EventSource('/__reload')
  events.onmessage = (e) => {
    if (e.data === 'reload') location.reload()
  }
}

wireToolbar()
wireLiveReload()
mount()
