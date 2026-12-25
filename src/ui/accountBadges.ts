import type { Locale } from '../domain/dates'
import type { Entry } from '../domain/model'
import { receiptNumber } from '../domain/schema'
import { discover } from '../services/uscis'
import { officeInfo } from './office'
import palette from './theme.css'

// Leave the portal's text nodes, controls and copyable receipt strings intact.
// A link or span can hold just the number. Only saved numbers get a badge,
// and a standalone number never triggers auto-add.
function anchors(root: HTMLElement) {
  const result = new Map<ChildNode, string>()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!(node instanceof Text)) continue
    const text = node.nodeValue ?? ''
    const match = /\b([a-z]{3}[-\s]?[\d*](?:-?\d){9})\s*$/i.exec(text)
    if (!match?.[1]) continue
    const number = receiptNumber(match[1])
    const parent = node.parentElement
    if (
      !number ||
      !(parent instanceof HTMLElement) ||
      parent.closest('script,style,noscript,textarea,select,pre,code,[hidden],[contenteditable]')
    )
      continue
    const standalone = /^[#:\s]*$/.test(text.slice(0, match.index))
    if (!standalone && !discover(text, []).includes(number)) continue
    if (!parent.getClientRects().length || getComputedStyle(parent).visibility !== 'visible')
      continue
    result.set(parent.closest('a,button,[role=button]') ?? node, number)
  }
  return result
}

function createBadge() {
  const host = document.createElement('span')
  host.setAttribute('data-caseledger-office', '')
  host.setAttribute('role', 'img')
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent =
    palette +
    `
    :host {all:initial;display:inline-block;vertical-align:middle;margin-inline-start:7px;max-width:100%;user-select:none}
    .office-badge {box-sizing:border-box;padding:2px 6px}
    @media print { :host { display:none } }`
  const text = document.createElement('span')
  text.className = 'office-badge'
  shadow.append(style, text)
  return { host, text }
}

// Keep the bindings local to this authenticated page. Reuse the same scan
// as auto-add and touch the DOM only if the label or its office changes.
export class AccountBadges {
  private targets = new Map<ChildNode, string>()
  private badges = new Map<ChildNode, ReturnType<typeof createBadge>>()
  private offices = new Map<string, ReturnType<typeof officeInfo>>()
  private theme: 'light' | 'dark' = 'light'

  scan = (root: HTMLElement) => {
    this.targets = anchors(root)
    this.sync()
  }

  update(rows: Entry[], lang: Locale, theme: 'light' | 'dark') {
    this.theme = theme
    this.offices = new Map(rows.map((row) => [row.receipt, officeInfo(row, lang)]))
    this.sync()
  }

  clear() {
    this.targets.clear()
    this.offices.clear()
    this.sync()
  }

  private sync() {
    for (const [anchor, number] of this.targets) {
      const info = this.offices.get(number)
      if (!anchor.isConnected || !info) continue
      const badge = this.badges.get(anchor) ?? createBadge()
      if (badge.text.dataset.theme !== this.theme) badge.text.dataset.theme = this.theme
      const title = `CaseLedger · ${info.title}`
      if (badge.host.title !== title) {
        badge.host.title = title
        badge.host.setAttribute('aria-label', title)
        badge.text.dataset.state = info.state
        badge.text.textContent = info.badge
      }
      if (anchor.nextSibling !== badge.host) anchor.after(badge.host)
      this.badges.set(anchor, badge)
    }
    for (const [anchor, badge] of this.badges) {
      const number = this.targets.get(anchor)
      const info = number && this.offices.get(number)
      if (!anchor.isConnected || !info) {
        badge.host.remove()
        this.badges.delete(anchor)
      }
    }
  }
}
