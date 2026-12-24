import type { Entry, Sample } from './model'
import type { CaseEvent, Detail, Evidence, Notice, Status, StatusRecord } from './schema'

export type ObservedEvent = { event: CaseEvent; firstSeenAt: number }

export function eventKey(event: CaseEvent) {
  return event.eventId
    ? JSON.stringify(['id', event.eventId])
    : JSON.stringify([
        'event',
        event.eventCode,
        event.eventTimestamp || event.eventDateTime,
        event.createdAtTimestamp || event.createdAt,
      ])
}

// Pair identical records first. A repeated ID or an anonymous event with
// the same code and time must not steal another occurrence's first-seen time.
export function matchRows<T extends object>(before: T[], after: T[], identity: (row: T) => string) {
  const remaining = new Map(before.entries())
  const matches = Array<number | undefined>(after.length).fill(undefined)
  function pair(key: (row: T) => string) {
    const groups = new Map<string, number[]>()
    for (const [i, row] of remaining) {
      const id = key(row)
      const group = groups.get(id) ?? []
      group.push(i)
      groups.set(id, group)
    }
    for (const [i, row] of after.entries()) {
      if (matches[i] !== undefined) continue
      const j = groups.get(key(row))?.shift()
      if (j === undefined) continue
      matches[i] = j
      remaining.delete(j)
    }
  }
  pair((row) => JSON.stringify(row, Object.keys(row).sort()))
  pair(identity)
  return { matches, remaining }
}

export function observeEvents(previous: ObservedEvent[], events: Detail['events'], at: number) {
  if (!events) return previous
  const { matches, remaining } = matchRows(
    previous.map((x) => x.event),
    events,
    eventKey,
  )
  const current = events.map((event, i) => {
    const j = matches[i]
    return { event, firstSeenAt: j === undefined ? at : (previous[j]?.firstSeenAt ?? at) }
  })
  return [...current, ...previous.filter((_, i) => remaining.has(i))]
}

export function eventObservations(entry: Entry): ObservedEvent[] {
  const last = entry.detail.last
  const saved = entry.observedEvents ?? []
  // Also show any rows present in an older snapshot but absent from its index.
  return last ? observeEvents(saved, last.value.events, last.at) : saved
}

export function currentStatus(s: Status): StatusRecord | undefined {
  if (
    !(
      s.statusTitle ||
      s.statusTitleSpanish ||
      s.statusText ||
      s.statusTextSpanish ||
      s.currentActionCode ||
      s.currentActionCodeDate
    )
  )
    return
  return {
    date: s.currentActionCodeDate,
    actionCode: s.currentActionCode,
    statusTitle: s.statusTitle,
    statusTitleSpanish: s.statusTitleSpanish,
    statusText: s.statusText,
    statusTextSpanish: s.statusTextSpanish,
  }
}

function records(status: Status) {
  const current = currentStatus(status)
  const history = status.historicalCaseStatuses ?? []
  return current ? [current, ...history] : history
}

// A status can disappear from the current slot without being copied into
// USCIS's history. Keep its original date instead of only the detection time.
export function earlierStatuses(previous: Entry, status: Status) {
  const last = previous.status.last
  if (!last) return
  const before = [...records(last.value), ...(previous.earlierStatuses ?? [])]
  const { remaining } = matchRows(before, records(status), (s) =>
    JSON.stringify([
      s.date,
      s.actionCode,
      s.statusTitle || s.statusTitleSpanish || s.description || s.text,
      s.jurisdiction,
      s.jurisdictionDescription,
    ]),
  )
  if (remaining.size) return [...remaining.values()]
}

export type Office = Pick<Status, 'jurisdiction' | 'jurisdictionDescription'>
export function officeLabel(office?: Office) {
  const name = office?.jurisdictionDescription
  const code = office?.jurisdiction
  return name && code && name !== code ? `${name} (${code})` : name || code || undefined
}

// Only the status response reports the current jurisdiction. If the latest
// response omitted it, show the last known office explicitly as saved data.
export function reportedOffice(row?: Entry) {
  if (row) {
    const status = row.status.last?.value
    if (officeLabel(status)) return { office: status, saved: !!row.status.error || row.archived }
    if (officeLabel(row.omittedStatus)) return { office: row.omittedStatus, saved: true }
  }
  return { office: undefined, saved: false }
}

export function initialOffice(entry: Entry): Sample<string> | undefined {
  if (entry.initialOffice) return entry.initialOffice
  // A legacy journal may already describe earlier offices. Do not backdate
  // today's office to the filing date or the first day of tracking.
  if (entry.journal.some((b) => b.changes.some((c) => c.kind === 'office'))) return
  const last = entry.status.last
  const value = officeLabel(last?.value)
  if (value && last) return { value, at: last.at }
}

export function noticesOf(entry: Entry): Sample<Notice[]> | undefined {
  const last = entry.detail.last
  return last?.value.notices ? { value: last.value.notices, at: last.at } : entry.savedNotices
}

// Only link an explicit, unique ID inside the same case. Request IDs, dates,
// names and event codes are insufficient to establish this relationship.
export function matchingNotice(request: Evidence, notices: Notice[]) {
  const id = request.noticeId
  if (!id) return
  const matches = notices.filter((n) => (n.noticeId || n.letterId) === id)
  return matches.length === 1 ? matches[0] : undefined
}
