export type DateValue = string | null | undefined
export type Locale = 'en' | 'es'
const dayMs = 86400000

// Bare dates are calendar days. The account service also sends a UTC midnight
// sentinel. Keep the precision through storage, display, sorting and export.
export function parseDate(value: DateValue) {
  if (!value) return
  const raw = value
    .trim()
    .replace(/^(\d{2})-(\d{2})-(\d{4})/, '$3-$1-$2')
    .replace(' ', 'T')
  const match =
    /^(\d{4})-(\d{2})-(\d{2})(T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:?\d\d)?)?$/.exec(raw)
  if (!match) return
  const day = raw.slice(0, 10)
  const local = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  if (!Number.isFinite(local.getTime()) || localDay(local) !== day) return
  const timed = !!match[4] && !/^T00:00(?::00(?:\.0+)?)?(?:Z|[+-]00:?00)?$/.test(match[4])
  const date = timed ? new Date(raw.replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) : local
  if (!Number.isFinite(date.getTime()) || raw.includes('T24:')) return
  return { date, timed, day: localDay(date), zoned: /(?:Z|[+-]\d\d:?\d\d)$/.test(raw) }
}

export function localDay(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
}
export function daysSince(value: DateValue, now = new Date()) {
  const parsed = parseDate(value)
  if (!parsed) return
  return (Date.parse(localDay(now)) - Date.parse(parsed.day)) / dayMs
}
export function relativeDays(value: DateValue, lang: Locale, now = new Date()) {
  const days = daysSince(value, now)
  if (days == null || days < 0) return
  if (days === 0) return lang === 'es' ? 'hoy' : 'today'
  if (days === 1) return lang === 'es' ? 'hace 1 día' : '1 day ago'
  return lang === 'es' ? `hace ${days} días` : `${days} days ago`
}
export function when(value: DateValue, lang: Locale, withTime = false) {
  const parsed = parseDate(value)
  if (!parsed) return '—'
  return parsed.date.toLocaleString(lang, {
    dateStyle: 'medium',
    timeStyle: withTime && parsed.timed ? 'short' : undefined,
  })
}
export function stamp(ms: number, lang: Locale) {
  return new Date(ms).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })
}
export function upcoming(value: DateValue, now: Date) {
  const d = parseDate(value)
  return d && (d.timed ? d.date >= now : d.day >= localDay(now))
}
export function calendar(value: DateValue, now: Date, uid: string) {
  const parsed = parseDate(value)
  if (!parsed) return
  const compact = (d: Date) =>
    d
      .toISOString()
      .replaceAll(/[-:]/g, '')
      .replace(/\.\d+Z$/, 'Z')
  // Without an explicit zone, preserve local wall time as a floating time.
  const time = parsed.zoned
    ? compact(parsed.date)
    : compact(new Date(parsed.date.getTime() - parsed.date.getTimezoneOffset() * 60000)).slice(
        0,
        -1,
      )
  const start = parsed.timed
    ? `DTSTART:${time}`
    : `DTSTART;VALUE=DATE:${parsed.day.replaceAll('-', '')}`
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CaseLedger//Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${uid}@caseledger.local`,
    `DTSTAMP:${compact(now)}`,
    start,
    'SUMMARY:Appointment',
    'DESCRIPTION:Verify the time and location on your official notice.',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    'DESCRIPTION:Appointment reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
