import { expect, it } from 'vitest'
import { calendar, daysSince, parseDate, relativeDays, upcoming } from '../../src/domain/dates'

it('keeps calendar days and date-only appointments intact on both sides of DST', () => {
  for (const [start, end] of [
    ['2026-03-07', new Date(2026, 2, 9)],
    ['2026-10-31', new Date(2026, 10, 2)],
  ] as const) {
    expect(daysSince(start, end)).toBe(2)
    expect(daysSince(`${start}T00:00:00.000Z`, end)).toBe(2)
    const d = parseDate(start)
    expect(d?.day).toBe(start)
    expect(d?.timed).toBe(false)
    expect(upcoming(start, new Date(`${start}T23:59:59`))).toBe(true)
    expect(upcoming(start, end)).toBe(false)
  }
})
it('parses legacy and ISO dates explicitly and rejects rolled or ambiguous dates', () => {
  expect(parseDate('07-18-2026 00:00:00')).toMatchObject({ day: '2026-07-18', timed: false })
  expect(parseDate('2026-06-04T02:09:53.542+0000')?.date.toISOString()).toBe(
    '2026-06-04T02:09:53.542Z',
  )
  for (const bad of [
    '2026-02-29',
    '04-31-2026 12:01:00',
    '2026-04-14T25:00',
    '0',
    'yesterday',
    undefined,
  ])
    expect(parseDate(bad)).toBeUndefined()
})
it('exports generic all-day and exact reminders without inventing an appointment time', () => {
  const now = new Date()
  expect(calendar('2026-07-08', now, 'test')).toContain('DTSTART;VALUE=DATE:20260708\r\n')
  expect(calendar('2026-07-08T16:00:00-04:00', now, 'test')).toContain('DTSTART:20260708T200000Z')
  expect(calendar('2026-07-08T16:00:00', now, 'test')).toContain('DTSTART:20260708T160000\r\n')
  expect(calendar('bad', now, 'test')).toBeUndefined()
})
it('formats relative calendar day ages in English and Spanish', () => {
  const now = new Date(2026, 7, 10)
  expect(relativeDays('2026-08-10', 'en', now)).toBe('today')
  expect(relativeDays('2026-08-10', 'es', now)).toBe('hoy')
  expect(relativeDays('2026-08-09', 'en', now)).toBe('1 day ago')
  expect(relativeDays('2026-08-09', 'es', now)).toBe('hace 1 día')
  expect(relativeDays('2026-08-01', 'en', now)).toBe('9 days ago')
  expect(relativeDays('2026-08-01', 'es', now)).toBe('hace 9 días')
  expect(relativeDays('2026-08-11', 'en', now)).toBeUndefined()
  expect(relativeDays(undefined, 'en', now)).toBeUndefined()
})
