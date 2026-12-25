import type { Failure, Readings, Result } from '../domain/model'
import {
  endpoints,
  list,
  receiptNumber,
  receiptSchema,
  type Sections,
  type Source,
} from '../domain/schema'

export const origin = 'https://my.uscis.gov'
const base = `${origin}/account/case-service/api/`
export class SignedOut extends Error {}

const failed = (error: Failure) => ({ ok: false as const, error })

async function request(path: string, signal: AbortSignal): Promise<Result<unknown>> {
  signal.throwIfAborted()
  let response: Response
  try {
    response = await fetch(base + path, {
      method: 'GET',
      credentials: 'same-origin',
      mode: 'same-origin',
      redirect: 'manual',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    })
  } catch {
    signal.throwIfAborted()
    return failed('network')
  }
  const type = response.headers.get('Content-Type')?.toLowerCase() || ''
  if (response.type === 'opaqueredirect' || (response.ok && type.includes('text/html')))
    throw new SignedOut()
  if (response.status === 401 || response.status === 403) return failed('restricted')
  if (response.status === 429) return failed('busy')
  if (!response.ok) return failed(response.status >= 500 ? 'network' : 'unavailable')
  if (response.status === 204) return failed('empty')
  if (!type.includes('json')) return failed('format')
  try {
    return { ok: true, value: await response.json() }
  } catch {
    signal.throwIfAborted()
    return failed('format')
  }
}
export async function session(signal: AbortSignal) {
  const result = await request('cases', signal)
  if (!result.ok) throw new SignedOut()
  const parsed = list.safeParse(result.value)
  if (!parsed.success) throw new SignedOut()
  return parsed.data.data.flatMap((item) => {
    const value = [item.receiptNumber, item.receipt_number, item.caseNumber, item.number].find(
      (n) => n && receiptNumber(n),
    )
    return value ? [value] : []
  })
}

export function discover(visible: string, fromList: string[]) {
  const matches = visible.matchAll(
    /\b(?:receipt(?:\s*(?:number|no\.?))?|n[uú]mero\s+de\s+recibo|recibo)\s*#?\s*:?\s*([a-z]{3}[-\s]?[\d*](?:-?\d){9})\b/gi,
  )
  const numbers = new Set<string>()
  function add(value: string) {
    const receipt = receiptNumber(value)
    if (receipt) numbers.add(receipt)
  }
  for (const value of fromList) add(value)
  for (const match of matches) {
    const prefix = visible.slice(Math.max(0, match.index - 24), match.index)
    if (/\b(?:example|sample|ejemplo)[\s:.-]*$/i.test(prefix)) continue
    add(match[1] ?? '')
  }
  return [...numbers]
}

// The account list can be empty while the page renders several case cards.
// Observe the host document, outside CaseLedger's shadow tree, including when
// the portal replaces the main element or fills in a label after page load.
export function watchReceipts(
  found: string[],
  update: (receipts: string[]) => void,
  onScan?: (root: HTMLElement) => void,
) {
  const page = location.href
  let previous: string | undefined
  let timer: number | undefined
  function scan() {
    timer = undefined
    if (location.href !== page) return
    const root = document.querySelector<HTMLElement>('main,[role=main]') ?? document.body
    // biome-ignore lint/performance/useDomNodeTextContent: Ignore hidden templates and scripts.
    const visible = root.getClientRects().length ? root.innerText : ''
    const receipts = discover(visible, found)
    // The portal can replace a card without changing its receipt number.
    onScan?.(root)
    const key = receipts.join(',')
    if (key === previous) return
    previous = key
    update(receipts)
  }
  const observer = new MutationObserver(() => {
    if (timer === undefined) timer = window.setTimeout(scan, 200)
  })
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributeFilter: ['class', 'hidden', 'style', 'open'],
  })
  scan()
  return () => {
    observer.disconnect()
    clearTimeout(timer)
  }
}

export type Raw = Partial<Record<Source, unknown>>
export async function readCase(receipt: string, signal: AbortSignal) {
  const n = encodeURIComponent(receiptSchema.parse(receipt))
  const raw: Raw = {}
  const paths = {
    detail: `cases/${n}`,
    status: `case_status/${n}`,
    documents: `cases/${n}/documents`,
  }
  let busy = false
  let restricted = false
  let checkedSession = false
  async function get<K extends Source>(key: K): Promise<Result<Sections[K]>> {
    if (busy) return failed('busy')
    if (restricted) return failed('restricted')
    const result = await request(paths[key], signal)
    if (!result.ok) {
      // A denial may apply to this receipt alone. Verify the session before
      // either stopping this receipt's checks or taking the panel down.
      if (result.error === 'restricted' && !checkedSession) {
        await session(signal)
        checkedSession = true
      }
      busy = result.error === 'busy'
      if (result.error === 'restricted' && (key === 'detail' || !raw.detail)) restricted = true
      return result
    }
    if (
      result.value &&
      typeof result.value === 'object' &&
      'data' in result.value &&
      result.value.data === null
    )
      return failed('empty')
    const parsed = endpoints[key].safeParse(result.value)
    if (!parsed.success) return failed('format')
    const data = parsed.data
    if (!Array.isArray(data) && data.receiptNumber !== receipt) return failed('format')
    if (
      'notices' in data &&
      data.notices?.some((x) => x.receiptNumber && x.receiptNumber !== receipt)
    )
      return failed('format')
    raw[key] = result.value
    // The generic key selects both the decoder and the matching result type.
    return { ok: true, value: data as Sections[K] }
  }
  const readings: Readings = {
    detail: await get('detail'),
    status: await get('status'),
    documents: await get('documents'),
  }
  signal.throwIfAborted()
  return { readings, raw, busy }
}
