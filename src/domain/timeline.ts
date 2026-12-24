import { type DateValue, type Locale, parseDate, when } from './dates'
import { type FieldChange, fieldsOf, label } from './fields'
import { changeFields, changeLabels, describeChange, fieldText } from './labels'
import type { Change, Entry } from './model'
import { meanings } from './niem'
import {
  currentStatus,
  eventObservations,
  initialOffice,
  noticesOf,
  officeLabel,
} from './observations'
import type { StatusRecord } from './schema'
import { language } from './summary'

export type EventTime = {
  kind: 'date' | 'recorded' | 'updated' | 'recordedAndUpdated'
  value: string
  at: number
}

export type TimelineRow = {
  kind:
    | 'status'
    | 'event'
    | 'office'
    | 'record'
    | 'notice'
    | 'appointment'
    | 'evidence'
    | 'document'
    | 'change'
  type: string
  title: string
  date?: DateValue
  code?: string | null
  recorded?: DateValue
  updated?: DateValue
  eventTimes?: EventTime[]
  titleSource?: 'status' | 'dictionary'
  firstSeenAt?: number
  previous?: boolean
  office?: string
  observedAt?: number
  change?: Change
  unread?: boolean
  description?: string
  fields?: FieldChange[]
}

function bestDate(...values: DateValue[]) {
  return values.find((value) => parseDate(value)) || values.find(Boolean)
}

// Keep the event date distinct from later activity on its record. Equal
// timestamps represent a single instant, even if their UTC offsets differ.
function eventTimes(dates: Pick<TimelineRow, 'date' | 'recorded' | 'updated'>) {
  const times = new Map<number, EventTime>()
  for (const kind of ['date', 'recorded', 'updated'] as const) {
    const value = dates[kind]
    const at = parseDate(value)?.date.getTime()
    if (!value || at == null) continue
    const same = times.get(at)
    if (!same) times.set(at, { kind, value, at })
    else if (same.kind === 'recorded' && kind === 'updated') same.kind = 'recordedAndUpdated'
  }
  return [...times.values()].sort((a, b) => b.at - a.at)
}

function time(row: TimelineRow) {
  return (
    row.observedAt ??
    row.eventTimes?.[0]?.at ??
    parseDate(row.date)?.date.getTime() ??
    row.firstSeenAt ??
    Number.NEGATIVE_INFINITY
  )
}

export function timeline(entry: Entry, lang: Locale): TimelineRow[] {
  const s = entry.status.last?.value
  const d = entry.detail.last?.value
  const t = language(lang)
  const rows: TimelineRow[] = []
  const descriptions = new Map<string, Set<string>>()

  function status(item: StatusRecord, current: boolean, previous = false) {
    const title =
      (lang === 'es' && item.statusTitleSpanish) ||
      item.statusTitle ||
      item.statusTitleSpanish ||
      (lang === 'es' && item.statusTextSpanish) ||
      item.statusText ||
      item.statusTextSpanish ||
      item.description ||
      item.text
    if (item.actionCode && title) {
      const titles = descriptions.get(item.actionCode) ?? new Set<string>()
      titles.add(title)
      descriptions.set(item.actionCode, titles)
    }
    // The current record and every history occurrence are distinct sources,
    // even if the title, timestamp and action code happen to be identical.
    rows.push({
      kind: 'status',
      type: current
        ? t('Current status', 'Estado actual')
        : t('Status history', 'Historial de estados'),
      title: title || t('Status without a title', 'Estado sin título'),
      date: item.date,
      code: item.actionCode,
      previous: previous || !!entry.status.error,
      office: officeLabel(item),
      fields: fieldsOf(undefined, item),
    })
  }
  if (s) {
    const current = currentStatus(s)
    if (current) status(current, true)
    for (const item of s.historicalCaseStatuses ?? []) status(item, false)
    for (const item of entry.earlierStatuses ?? []) status(item, false, true)
  }

  for (const [index, { event: e, firstSeenAt }] of eventObservations(entry).entries()) {
    const code = e.eventCode || ''
    // Reused codes can be attached to several different case statuses.
    // Don't assign a later status to every earlier occurrence of that code.
    const titles = descriptions.get(code)
    const known = titles?.size === 1 ? titles.values().next().value : undefined
    const definition = Object.hasOwn(meanings, code) ? meanings[code] : null
    const dates = {
      date: bestDate(e.eventTimestamp, e.eventDateTime),
      recorded: bestDate(e.createdAtTimestamp, e.createdAt),
      updated: bestDate(e.updatedAtTimestamp, e.updatedAt),
    }
    rows.push({
      kind: 'event',
      type: t('Event', 'Evento'),
      titleSource: e.eventDescription
        ? undefined
        : known
          ? 'status'
          : definition
            ? 'dictionary'
            : undefined,
      title:
        e.eventDescription ||
        known ||
        definition ||
        t('Untranslated event', 'Evento sin traducción'),
      ...dates,
      eventTimes: eventTimes(dates),
      firstSeenAt,
      previous: !!entry.detail.error || index >= (d?.events?.length ?? 0),
      code,
      office: officeLabel(e),
      fields: fieldsOf(undefined, e),
    })
  }

  const filing = bestDate(d?.submissionTimestamp, d?.submissionDate, s?.submittedDate)
  if (filing)
    rows.push({
      kind: 'record',
      type: t('Filing', 'Presentación'),
      title: t('Case submitted', 'Caso presentado'),
      date: filing,
      fields: fieldsOf(undefined, { ...d, submittedDate: s?.submittedDate }, [
        'submissionTimestamp',
        'submissionDate',
        'submittedDate',
        'elisChannelType',
        'formName',
      ]),
      code: d?.formType || s?.formType,
    })
  const updated = bestDate(d?.updatedAtTimestamp, d?.updatedAt)
  if (updated)
    rows.push({
      kind: 'record',
      type: t('Case record', 'Registro del caso'),
      title: t('Record updated', 'Registro actualizado'),
      date: updated,
      fields: fieldsOf(undefined, d, ['updatedAt', 'updatedAtTimestamp']),
    })
  if (s?.modifiedDate)
    rows.push({
      kind: 'record',
      type: t('Status record', 'Registro de estado'),
      title: t('Status updated', 'Estado actualizado'),
      date: s.modifiedDate,
    })
  for (const n of noticesOf(entry)?.value ?? []) {
    const info = { previous: !!entry.detail.error || !d?.notices, fields: fieldsOf(undefined, n) }
    rows.push({
      ...info,
      kind: 'notice',
      type: t('Notice', 'Aviso'),
      title: n.actionType || t('Notice issued', 'Aviso emitido'),
      date: n.generationDate,
    })
    if (n.appointmentDateTime)
      rows.push({
        ...info,
        kind: 'appointment',
        type: t('Scheduled date', 'Fecha programada'),
        title: t('Appointment', 'Cita'),
        date: n.appointmentDateTime,
      })
  }
  for (const r of d?.evidenceRequests ?? entry.omittedDetail?.evidenceRequests ?? []) {
    const info = {
      kind: 'evidence' as const,
      type: t('Evidence', 'Evidencia'),
      previous: !!entry.detail.error || !d?.evidenceRequests,
      fields: fieldsOf(undefined, r),
    }
    rows.push({
      ...info,
      title: r.actionType || t('Request issued', 'Solicitud emitida'),
      date: r.generationDate,
    })
    if (r.expirationDate)
      rows.push({
        ...info,
        title: t('Reported deadline', 'Plazo indicado'),
        date: r.expirationDate,
      })
    if (r.latestResponseDate)
      rows.push({
        ...info,
        title: t('Latest response recorded', 'Última respuesta registrada'),
        date: r.latestResponseDate,
      })
  }
  for (const doc of entry.documents.last?.value ?? [])
    rows.push({
      kind: 'document',
      type: doc.sourceType || t('Document', 'Documento'),
      title: doc.type || doc.fileName || t('Document', 'Documento'),
      date: doc.createDate,
      previous: !!entry.documents.error,
      fields: fieldsOf(undefined, doc),
    })

  // Local observations have their own timestamps. A reported jurisdiction
  // has no effective transfer date in the current status response.
  const first = initialOffice(entry)
  if (first)
    rows.push({
      kind: 'office',
      type: t('Office', 'Oficina'),
      title: t('First reported office', 'Primera oficina indicada'),
      observedAt: first.at,
      description: first.value,
    })
  for (const batch of entry.journal) {
    for (const change of batch.changes) {
      const fields = changeFields(change)
      const isEvent = change.kind.startsWith('event')
      const code = isEvent ? describeChange(change, lang) : undefined
      let description = isEvent ? undefined : describeChange(change, lang)
      if (isEvent) {
        const revised = fields.find((f) => f.key !== 'eventCode' && f.key !== 'eventId')
        const eventDate = fields.find(
          (f) => f.key === 'eventTimestamp' || f.key === 'eventDateTime',
        )
        const date = eventDate?.after || eventDate?.before
        if ((change.kind === 'eventUpdated' || change.kind === 'eventRestored') && revised)
          description = [label(revised.key, lang), fieldText(revised, lang)].join(' · ')
        else if (date)
          description = [t('Event date', 'Fecha del evento'), when(date, lang, true)].join(' · ')
      }
      rows.push({
        kind: change.kind === 'office' ? 'office' : 'change',
        type:
          change.kind === 'office'
            ? t('Office', 'Oficina')
            : change.source === 'status'
              ? t('Status change', 'Cambio de estado')
              : change.source === 'detail'
                ? t('Case change', 'Cambio del caso')
                : t('Change', 'Cambio'),
        title: t(...changeLabels[change.kind]),
        code,
        description,
        fields,
        change,
        observedAt: batch.at,
        unread: batch.number > entry.seen,
      })
    }
  }
  return rows
    .map((row) => ({ row, at: time(row) }))
    .sort((a, b) => b.at - a.at)
    .map(({ row }) => row)
}
