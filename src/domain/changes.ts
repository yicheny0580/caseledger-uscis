import { documentChanges } from './documents'
import { type Field, fieldsOf, present } from './fields'
import type { Change, ChangeKind, Entry, Readings, Result, Section } from './model'
import {
  earlierStatuses,
  eventKey,
  eventObservations,
  initialOffice,
  matchRows,
  noticesOf,
  observeEvents,
  officeLabel,
} from './observations'
import type { Detail, Status } from './schema'

function merge<T>(previous: Section<T>, result: Result<T>, at: number): Section<T> {
  return result.ok
    ? { last: { at, value: result.value }, attemptedAt: at }
    : { last: previous.last, error: result.error, attemptedAt: at }
}

// An omitted field isn't a reversal. Retain its last known value for the
// next comparison, separately from the response displayed as current.
function known<T extends object>(latest: T, omitted?: Partial<T>): T {
  return { ...latest, ...omitted }
}
function omitted<T extends object>(current: T, previous?: T): Partial<T> | undefined {
  if (!previous) return
  const missing: Partial<T> = {}
  for (const key of Object.keys(previous) as (keyof T)[])
    if (!present(current[key]) && present(previous[key])) missing[key] = previous[key]
  if (Object.keys(missing).length) return missing
}

function compareOffices(a: Status, b: Status) {
  // A newly supplied code or name by itself doesn't establish a change.
  let comparable = false
  for (const key of ['jurisdiction', 'jurisdictionDescription'] as const) {
    if (!a[key] || !b[key]) continue
    if (a[key] !== b[key]) return 'changed'
    comparable = true
  }
  return comparable ? 'same' : 'unknown'
}

type RecordFields = Partial<Record<Field, unknown>>
function compareList<T extends RecordFields>(
  changes: Change[],
  before: T[],
  after: T[] | null | undefined,
  key: (row: T) => string,
  compare: (old: T | undefined, row: T, restored: boolean) => Change,
  missing: (old: T) => Change,
  active = before.length,
) {
  if (!after) return
  const { matches, remaining } = matchRows(before, after, key)
  for (const [i, row] of after.entries()) {
    const j = matches[i]
    const old = j === undefined ? undefined : before[j]
    const restored = j !== undefined && j >= active
    const fields = fieldsOf(old, row)
    if (old && !fields.length && !restored) continue
    changes.push({ ...compare(old, row, restored), fields })
  }
  for (const [i, old] of remaining) {
    if (i >= active) continue
    changes.push({ ...missing(old), fields: fieldsOf(old) })
  }
}

function compareFields(
  changes: Change[],
  source: 'detail' | 'status',
  a: RecordFields,
  b: RecordFields,
) {
  return (kind: ChangeKind, ...keys: Field[]) => {
    const fields = fieldsOf(a, b, keys).filter((field) => field.after !== undefined)
    const first = fields[0]
    if (!first) return
    const wording = first.key === 'statusText' || first.key === 'statusTextSpanish'
    changes.push({
      kind: wording ? 'wording' : kind,
      source,
      before: first.before,
      after: first.after,
      fields,
    })
  }
}

function statusChanges(a: Status, b: Status, changes: Change[]) {
  const group = compareFields(changes, 'status', a, b)
  group(
    'status',
    'statusTitle',
    'statusTitleSpanish',
    'currentActionCode',
    'currentActionCodeDate',
    'statusText',
    'statusTextSpanish',
  )
  if (compareOffices(a, b) === 'changed') {
    changes.push({ kind: 'office', before: officeLabel(a), after: officeLabel(b) })
  }
  group('form', 'formType')
  group('refund', 'isPremiumRefunded')
  group('premium', 'isPremiumProcessed')
  group('updated', 'modifiedDate')
  group('submitted', 'submittedDate')
  const title = (row: NonNullable<Status['historicalCaseStatuses']>[number]) =>
    row.statusTitle ||
    row.statusTitleSpanish ||
    row.statusText ||
    row.actionCode ||
    row.date ||
    undefined
  compareList(
    changes,
    a.historicalCaseStatuses ?? [],
    b.historicalCaseStatuses,
    (row) => JSON.stringify([row.actionCode, row.date]),
    (old, row) => ({ kind: 'history', before: old && title(old), after: title(row) }),
    (old) => ({ kind: 'historyMissing', before: title(old) }),
  )
}

function detailChanges(previous: Entry, a: Detail, b: Detail, changes: Change[]) {
  const group = compareFields(changes, 'detail', a, b)
  group('closed', 'closed')
  group('action', 'actionRequired')
  group('submitted', 'submissionDate', 'submissionTimestamp')
  group('form', 'formType', 'formName')
  group('channel', 'elisChannelType')
  group('premium', 'isPremiumProcessed')
  group(
    'indicator',
    'ackedByAdjudicatorAndCms',
    'cmsFailure',
    'nonElisPaperFiled',
    'noticeMailingPrefIndicator',
    'docMailingPrefIndicator',
    'areAllGroupStatusesComplete',
    'areAllGroupMembersAuthorizedForTravel',
  )
  compareList(
    changes,
    a.evidenceRequests ?? [],
    b.evidenceRequests,
    (row) => row.noticeId || row.requestId || JSON.stringify([row.generationDate, row.actionType]),
    (old, row) => ({
      kind: 'request',
      before: old && JSON.stringify(old),
      after: JSON.stringify(row),
    }),
    (old) => ({ kind: 'requestMissing', before: JSON.stringify(old) }),
  )
  compareList(
    changes,
    noticesOf(previous)?.value ?? [],
    b.notices,
    (row) => row.letterId || row.noticeId || JSON.stringify([row.generationDate, row.actionType]),
    (old, row) => {
      if (row.appointmentDateTime && row.appointmentDateTime !== old?.appointmentDateTime)
        return {
          kind: 'appointment',
          before: old?.appointmentDateTime ?? undefined,
          after: row.appointmentDateTime,
        }
      if (old?.appointmentDateTime && !row.appointmentDateTime)
        return { kind: 'appointmentMissing', before: old.appointmentDateTime }
      return {
        kind: 'notice',
        before: old?.actionType ?? undefined,
        after: row.actionType || row.generationDate || undefined,
      }
    },
    (old) => ({
      kind: 'noticeMissing',
      before: [old.actionType, old.appointmentDateTime || old.generationDate]
        .filter(Boolean)
        .join(' · '),
    }),
  )
  const observed = eventObservations(previous)
  compareList(
    changes,
    observed.map((x) => x.event),
    b.events,
    eventKey,
    (old, row, restored) => ({
      kind: restored ? 'eventRestored' : old ? 'eventUpdated' : 'event',
      before: old?.eventCode ?? undefined,
      after: row.eventCode ?? undefined,
      recordId: row.eventId ?? undefined,
    }),
    (old) => ({
      kind: 'eventMissing',
      before: old.eventCode ?? undefined,
      recordId: old.eventId ?? undefined,
    }),
    a.events?.length ?? observed.length,
  )
  // A case timestamp can move independently, even during a status change.
  group('updated', 'updatedAtTimestamp', 'updatedAt')
}

export function diff(previous: Entry, readings: Readings) {
  const changes: Change[] = []
  const { status: s, detail: d, documents: docs } = readings
  const status = previous.status.last?.value
  const detail = previous.detail.last?.value
  if (s.ok && status) statusChanges(known(status, previous.omittedStatus), s.value, changes)
  if (docs.ok && previous.documents.last)
    changes.push(...documentChanges(previous.documents.last.value, docs.value))
  if (d.ok && detail)
    detailChanges(previous, known(detail, previous.omittedDetail), d.value, changes)
  return changes
}

export function reconcile(previous: Entry, readings: Readings, at: number): Entry {
  const changes = diff(previous, readings)
  const number = (previous.journal[0]?.number ?? 0) + 1
  const { detail, status } = readings
  const oldStatus = previous.status.last?.value
  const oldDetail = previous.detail.last?.value
  const priorStatus = oldStatus && known(oldStatus, previous.omittedStatus)
  const omittedStatus = status.ok ? omitted(status.value, priorStatus) : previous.omittedStatus
  if (
    omittedStatus &&
    status.ok &&
    priorStatus &&
    officeLabel(status.value) &&
    compareOffices(priorStatus, status.value) !== 'same'
  ) {
    // Never pair a new code with a name we cannot tie to that office.
    delete omittedStatus.jurisdiction
    delete omittedStatus.jurisdictionDescription
  }
  const omittedDetail = detail.ok
    ? omitted(detail.value, oldDetail && known(oldDetail, previous.omittedDetail))
    : previous.omittedDetail
  if (omittedDetail && detail.ok) delete omittedDetail.notices // savedNotices carries its timestamp.
  const next: Entry = {
    ...previous,
    omittedDetail,
    omittedStatus,
    initialOffice: initialOffice(previous),
    earlierStatuses: status.ok ? earlierStatuses(previous, status.value) : previous.earlierStatuses,
    observedEvents: observeEvents(
      eventObservations(previous),
      detail.ok ? detail.value.events : undefined,
      at,
    ),
    savedNotices:
      detail.ok && detail.value.notices == null
        ? noticesOf(previous)
        : detail.ok
          ? undefined
          : previous.savedNotices,
    detail: merge(previous.detail, detail, at),
    status: merge(previous.status, status, at),
    documents: merge(previous.documents, readings.documents, at),
    journal: changes.length ? [{ at, number, changes }, ...previous.journal] : previous.journal,
  }
  next.initialOffice ??= initialOffice(next)
  return next
}
