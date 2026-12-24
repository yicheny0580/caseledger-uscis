import { type Locale, localDay, upcoming } from './dates'
import type { Entry } from './model'
import { noticesOf } from './observations'
import type { Evidence } from './schema'

export function evidenceState(r: Evidence) {
  const recorded = r.isRespondedTo === true || (r.responseCount ?? 0) > 0 || !!r.latestResponseDate
  if (recorded && (r.isRespondedTo === false || r.responseCount === 0)) return 'conflict'
  if (recorded) return 'recorded'
  if (r.finalized) return 'finalized'
  if (r.isExpired) return 'expired'
  if (r.isRespondedTo === false) return 'open'
  return 'unknown'
}

export function actions(entry: Entry, now: Date) {
  const d = entry.detail.last?.value
  const result: {
    kind: 'action' | 'evidence' | 'appointment' | 'inquiry'
    date?: string | null
    stale?: boolean
  }[] = []
  const stale = !!entry.detail.error
  if (d?.actionRequired) result.push({ kind: 'action', stale })
  for (const r of d?.evidenceRequests ?? []) {
    const state = evidenceState(r)
    if (state !== 'recorded' && state !== 'finalized')
      result.push({ kind: 'evidence', date: r.expirationDate, stale })
  }
  for (const n of noticesOf(entry)?.value ?? []) {
    if (upcoming(n.appointmentDateTime, now))
      result.push({ kind: 'appointment', date: n.appointmentDateTime, stale: stale || !d?.notices })
  }
  if (entry.inquiry && entry.inquiry <= localDay(now) && !d?.closed)
    result.push({ kind: 'inquiry', date: entry.inquiry })
  return result
}

export function language(lang: Locale) {
  return (english: string, spanish: string) => (lang === 'es' ? spanish : english)
}
