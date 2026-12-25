import type { Locale } from './dates'
import type { FieldChange } from './fields'
import type { ObservedEvent } from './observations'
import type { CaseDocument, Detail, Notice, Sections, Source, Status, StatusRecord } from './schema'

export type Failure = 'unavailable' | 'restricted' | 'network' | 'busy' | 'format' | 'empty'
export type Sample<T> = { value: T; at: number }
export type Result<T> = { ok: true; value: T } | { ok: false; error: Failure }
export type Readings = { [K in Source]: Result<Sections[K]> }
export type Section<T> = { last?: Sample<T>; error?: Failure; attemptedAt?: number }
export type CaseData = { [K in Source]: Section<Sections[K]> }

export type ChangeKind =
  | 'status'
  | 'wording'
  | 'history'
  | 'historyMissing'
  | 'office'
  | 'form'
  | 'channel'
  | 'indicator'
  | 'updated'
  | 'action'
  | 'closed'
  | 'request'
  | 'requestMissing'
  | 'appointment'
  | 'notice'
  | 'event'
  | 'eventUpdated'
  | 'eventMissing'
  | 'eventRestored'
  | 'document'
  | 'documentMissing'
  | 'noticeMissing'
  | 'appointmentMissing'
  | 'premium'
  | 'refund'
  | 'submitted'
export type Change = {
  kind: ChangeKind
  before?: string
  after?: string
  fields?: FieldChange[]
  recordId?: string
  source?: Source
  document?: { previous?: CaseDocument; current?: CaseDocument }
}
export type ChangeBatch = { at: number; number: number; changes: Change[] }
export type CaseInfo = { receipt: string; nickname: string; group: string; inquiry: string }
export type Entry = CaseInfo &
  CaseData & {
    id: string
    addedAt: number
    archived: boolean
    journal: ChangeBatch[]
    observedEvents?: ObservedEvent[]
    earlierStatuses?: StatusRecord[]
    initialOffice?: Sample<string>
    // Only fields omitted from the latest successful response. Kept for
    // comparisons across gaps, never merged into the current USCIS response.
    omittedDetail?: Partial<Detail>
    omittedStatus?: Partial<Status>
    savedNotices?: Sample<Notice[]>
    seen: number
  }
export type Preferences = {
  lang: Locale
  theme: 'auto' | 'dark' | 'light'
  autoAdd: boolean
  notify: boolean
  interval: number
  hide: boolean
}
export const defaults: Preferences = {
  lang: 'en',
  theme: 'auto',
  autoAdd: true,
  notify: false,
  interval: 0,
  hide: false,
}
export function blank(info: CaseInfo): Entry {
  return {
    ...info,
    id: crypto.randomUUID(),
    addedAt: Date.now(),
    archived: false,
    journal: [],
    seen: 0,
    detail: {},
    status: {},
    documents: {},
  }
}
export function unread(entry: Entry) {
  return entry.journal.reduce((n, b) => n + (b.number > entry.seen ? b.changes.length : 0), 0)
}
export function filed(entry: Entry) {
  const d = entry.detail.last?.value
  return d?.submissionDate ?? d?.submissionTimestamp ?? entry.status.last?.value.submittedDate
}
export function form(entry: Entry) {
  return entry.detail.last?.value.formType || entry.status.last?.value.formType
}
export function safeForm(entry: Entry) {
  const code = form(entry) ?? ''
  return /^[A-Z]{1,2}-\d{2,4}[A-Z]{0,2}$/.test(code) ? code : undefined
}
