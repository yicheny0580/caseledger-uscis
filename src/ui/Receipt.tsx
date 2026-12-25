import { type ComponentChildren, createContext } from 'preact'
import { useContext, useMemo } from 'preact/hooks'
import type { Locale } from '../domain/dates'
import type { Entry } from '../domain/model'
import { receiptNumber } from '../domain/schema'
import { language } from '../domain/summary'
import { CopyButton, Icon } from './common'
import { officeInfo } from './office'

type Offices = {
  rows: ReadonlyMap<string, Entry>
  lang: Locale
  hide: boolean
}
const OfficeContext = createContext<Offices>({ rows: new Map(), lang: 'en', hide: true })

// Each rendered surface (including the independent print document) can
// resolve the office only for the receipts within its own scope.
export function ReceiptProvider({
  rows,
  lang,
  hide = false,
  children,
}: {
  rows: Entry[]
  lang: Locale
  hide?: boolean
  children: ComponentChildren
}) {
  const value = useMemo(
    () => ({
      rows: new Map(rows.map((row) => [row.receipt, row])),
      lang,
      hide,
    }),
    [rows, lang, hide],
  )
  return <OfficeContext.Provider value={value}>{children}</OfficeContext.Provider>
}

export function OfficeBadge({ number, full = false }: { number: string; full?: boolean }) {
  const { hide, rows, lang } = useContext(OfficeContext)
  if (hide) return null
  const row = rows.get(receiptNumber(number) ?? '')
  const { badge, name, state, title } = officeInfo(row, lang)
  return (
    <>
      <span class="office-badge" data-state={state} title={title} role="img" aria-label={title}>
        <Icon name="office" />
        {badge}
      </span>
      {full && name && (
        <span class="office-name" aria-hidden="true">
          {name}
        </span>
      )}
    </>
  )
}

export function Receipt({
  number,
  full = false,
  copyable = false,
}: {
  number: string
  full?: boolean
  copyable?: boolean
}) {
  const { hide, lang } = useContext(OfficeContext)
  if (hide) return null
  const t = language(lang)
  return (
    <span class="receipt">
      <span class="receipt-number">{number}</span>
      {copyable && (
        <CopyButton
          value={number}
          label={t('Copy receipt number', 'Copiar número de recibo')}
          copiedLabel={t('Copied', 'Copiado')}
          class="subtle copy-inline"
        />
      )}
      <OfficeBadge number={number} full={full} />
    </span>
  )
}

// Keep the original wording and case of embedded numbers. A match in free
// text never causes a request or assigns another case's office to a receipt.
export function ReceiptText({ text, literal }: { text?: string | null; literal?: boolean }) {
  const { rows, hide } = useContext(OfficeContext)
  if (!text || hide) return null
  // Underscores often delimit receipts in filenames. Don't match inside a longer ID.
  const parts = text.split(/(?<![a-z0-9])([a-z]{3}[-\s]?[\d*](?:-?\d){9})(?![a-z0-9])/gi)
  if (parts.length === 1) return text
  const tracked = (part: string, i: number) => i % 2 === 1 && rows.has(receiptNumber(part) ?? '')
  if (literal)
    return (
      <>
        {text}
        {[...new Set(parts.filter(tracked))].map((n) => (
          <>
            {' '}
            <OfficeBadge number={n} />
          </>
        ))}
      </>
    )
  return <>{parts.map((part, i) => (tracked(part, i) ? <Receipt number={part} /> : part))}</>
}
