import * as fc from 'fast-check'
import { expect, it } from 'vitest'
import { reconcile } from '../../src/domain/changes'
import { blank, type Readings } from '../../src/domain/model'
import { type Detail, endpoints, type Status } from '../../src/domain/schema'
import { scrub, shareTimeline, shareZones } from '../../src/domain/share'
import { receipt, sample } from '../data'

function read(detail: Partial<Detail> = {}, status: Partial<Status> = {}): Readings {
  const data = sample()
  return {
    detail: { ok: true, value: endpoints.detail.parse({ data: { ...data.detail, ...detail } }) },
    status: { ok: true, value: endpoints.status.parse({ data: { ...data.status, ...status } }) },
    documents: { ok: true, value: data.documents },
  }
}

function start(data: Readings = read(), at = Date.parse('2026-08-05T13:10:00Z')) {
  return reconcile(
    blank({ receipt, nickname: 'PRIVATE_ALIAS', group: 'PRIVATE_GROUP', inquiry: '2026-10-01' }),
    data,
    at,
  )
}

it('scrubs receipt numbers and tracking numbers while keeping normal text intact', () => {
  expect(scrub(undefined)).toBeUndefined()
  expect(scrub('   ')).toBeUndefined()
  expect(scrub(`Case ${receipt} and ABC*000000009`)).toBe('Case [redacted] and [redacted]')
  expect(scrub('Mail 9400000000000000000000 or EA000000000US')).toBe(
    'Mail [redacted] or [redacted]',
  )
  expect(scrub('  Lockbox  ')).toBe('Lockbox')
})

it('produces a neutral chronological timeline with API events, silent updates, office changes and time zone conversion', () => {
  const base = start(
    read(
      {
        elisChannelType: 'Lockbox',
        isPremiumProcessed: true,
        ackedByAdjudicatorAndCms: false,
        updatedAtTimestamp: '2026-08-04T09:00:00Z',
        notices: [
          {
            letterId: 'SECRET_LETTER_ID',
            actionType: 'Appointment Scheduled',
            generationDate: '2026-06-19T23:43:31Z',
            appointmentDateTime: '2026-08-20T14:00:00Z',
            noticeText: 'SECRET_NOTICE_TEXT',
            trackingNumber: '9400000000000000000000',
          },
        ],
        evidenceRequests: [
          {
            requestId: 'SECRET_REQUEST_ID',
            noticeId: 'SECRET_NOTICE_ID',
            actionType: 'Request for evidence',
            generationDate: '2026-08-02',
            expirationDate: '2026-09-09',
            latestResponseDate: '2026-08-08T16:30:00Z',
          },
        ],
        events: [
          {
            eventId: 'SECRET_EVENT_1',
            eventCode: 'IAF',
            eventTimestamp: '2026-05-04T14:22:00Z',
          },
          {
            eventId: 'SECRET_EVENT_2',
            eventCode: 'FTA0',
            eventTimestamp: '2026-07-09T21:58:24.159Z',
            updatedAtTimestamp: '2026-07-09T21:58:24.159Z',
            jurisdiction: 'NBC',
          },
          {
            eventId: 'SECRET_EVENT_3',
            eventCode: 'SA',
            eventTimestamp: '2026-08-06T00:15:00Z',
            updatedAtTimestamp: '2026-08-09T18:12:58Z',
          },
        ],
      },
      {
        statusText: `SECRET_STATUS_TEXT ${receipt}`,
        historicalCaseStatuses: [
          {
            date: '05-04-2026 00:00:00',
            actionCode: 'IAF',
            statusTitle: 'Case Was Received',
          },
          {
            // Duplicate of current status — should not appear twice.
            date: '2026-07-09',
            actionCode: 'FTA0',
            statusTitle: 'Case Is Being Actively Reviewed',
          },
        ],
      },
    ),
  )

  const moved = reconcile(
    base,
    read(
      {
        elisChannelType: 'Lockbox',
        isPremiumProcessed: true,
        ackedByAdjudicatorAndCms: true,
        updatedAtTimestamp: '2026-08-09T20:45:00Z',
        notices: base.detail.last!.value.notices,
        evidenceRequests: base.detail.last!.value.evidenceRequests,
        events: base.detail.last!.value.events,
      },
      {
        statusText: `SECRET_STATUS_TEXT ${receipt}`,
        jurisdiction: 'NSC',
        jurisdictionDescription: 'Nebraska Service Center',
        historicalCaseStatuses: base.status.last!.value.historicalCaseStatuses,
      },
    ),
    Date.parse('2026-08-07T18:16:00Z'),
  )

  const now = new Date('2026-08-10T15:00:00Z')
  const utc = shareTimeline(moved, { lang: 'en', zone: 'UTC', now })
  const eastern = shareTimeline(moved, { lang: 'en', zone: 'America/New_York', now })
  const pacific = shareTimeline(moved, { lang: 'en', zone: 'America/Los_Angeles', now })

  expect(utc).toBe(
    [
      'Form I-485 · Lockbox · Premium processing',
      'Filed: 2026-05-04 (98 days)',
      'Current office: Nebraska Service Center (NSC)',
      'Current status: Case Is Being Actively Reviewed (2026-07-09)',
      'Last API update: 2026-08-09 20:45 UTC',
      '',
      'Timeline',
      '- 2026-05-04 (Day 0) — Case filed (Lockbox)',
      '- 2026-05-04 (Day 0) — Status: Case Was Received [IAF]',
      '- 2026-05-04 14:22 UTC (Day 0) — API event [IAF]: Receipt letter emailed',
      '- 2026-06-19 (+46d) — Notice: Appointment Scheduled (Appointment date: 2026-08-20)',
      '- 2026-07-09 21:58 UTC (+66d) — Status: Case Is Being Actively Reviewed [FTA0]',
      '- 2026-07-09 21:58 UTC (+66d) — API event [FTA0]: Database checks received · NBC',
      '- 2026-08-02 (+90d) — Request for evidence (Deadline: 2026-09-09)',
      '- 2026-08-04 09:00 UTC (+92d) — API record updated (no status change)',
      '- 2026-08-07 (+95d) — Reported office changed: National Benefits Center (NBC) → Nebraska Service Center (NSC)',
      '- 2026-08-07 (+95d) — API flag: Adjudicator & CMS acknowledged',
      '- 2026-08-08 16:30 UTC (+96d) — Evidence response recorded',
      '- 2026-08-09 18:12 UTC (+97d) — API event [SA] (event: 2026-08-06 00:15 UTC)',
      '- 2026-08-09 20:45 UTC (+97d) — API record updated (no status change)',
    ].join('\n'),
  )

  // Time zone conversion updates timed timestamps and preserves bare dates.
  expect(eastern).toContain('Last API update: 2026-08-09 16:45 EDT')
  expect(eastern).toContain('- 2026-05-04 (Day 0) — Case filed (Lockbox)')
  expect(eastern).toContain(
    '- 2026-08-09 14:12 EDT (+97d) — API event [SA] (event: 2026-08-05 20:15 EDT)',
  )
  expect(pacific).toContain('Last API update: 2026-08-09 13:45 PDT')
  expect(pacific).toContain('- 2026-08-04 02:00 PDT (+92d) — API record updated (no status change)')

  // No sensitive data or tool branding ever leaks.
  for (const forbidden of [
    receipt,
    'PRIVATE_ALIAS',
    'PRIVATE_GROUP',
    'SECRET_',
    'PRIVATE-FILENAME',
    'test-file',
    '9400000000000000000000',
    'CaseLedger',
    'Observed',
    'Untranslated',
    '14:00',
    '10:00',
  ]) {
    expect(utc).not.toContain(forbidden)
  }
})

it('handles Spanish locale, fallbacks, undated records, winter standard time, and empty cases', () => {
  const minimal = blank({ receipt, nickname: 'Secret', group: 'Secret', inquiry: '2026-10-01' })
  expect(shareTimeline(minimal, { lang: 'en', zone: 'UTC' })).toBe('USCIS Case')
  expect(shareTimeline(minimal, { lang: 'es', zone: 'UTC' })).toBe('Caso USCIS')

  const row = start(
    read(
      {
        formType: 'NOT A VALID FORM',
        elisChannelType: null,
        submissionDate: '2026-01-10',
        submissionTimestamp: null,
        updatedAtTimestamp: '2026-01-10T00:00:00Z',
        updatedAt: '2026-01-10',
        notices: [{ appointmentDateTime: '2026-01-20' }],
        evidenceRequests: [{ expirationDate: '2026-02-01' }],
        events: [
          { eventCode: 'LDA', createdAtTimestamp: '2026-01-11T05:00:00Z' },
          { eventDescription: 'Custom wording', eventDateTime: '2026-01-09' },
          { eventCode: 'Q99' },
        ],
      },
      {
        formType: null,
        statusTitle: null,
        statusTitleSpanish: 'Caso recibido',
        currentActionCode: 'ZZZ',
        currentActionCodeDate: null,
        jurisdiction: 'NBC',
        jurisdictionDescription: null,
        historicalCaseStatuses: [{ actionCode: 'ONLY', date: '2026-01-10' }],
      },
    ),
  )

  const es = shareTimeline(
    { ...row, archived: true },
    { lang: 'es', zone: 'America/New_York', now: new Date('2026-01-11T12:00:00Z') },
  )
  expect(es).toContain('Caso USCIS')
  expect(es).toContain('Presentado: 2026-01-10 (1 día)')
  expect(es).toContain('Última oficina conocida: NBC')
  expect(es).toContain('Estado actual: Caso recibido')
  expect(es).toContain('- 2026-01-09 — Evento API: Custom wording')
  expect(es).toContain('- 2026-01-10 (Día 0) — Caso presentado')
  expect(es).toContain('- 2026-01-10 (Día 0) — Estado [ONLY]')
  expect(es).toContain('- 2026-01-11 00:00 EST (+1d) — Evento API [LDA]: Card produced')
  expect(es).toContain('- 2026-01-20 (+10d) — Aviso: Aviso (Fecha de cita: 2026-01-20)')
  expect(es).toContain('- 2026-02-01 (+22d) — Solicitud de evidencia (Fecha límite: 2026-02-01)')
  expect(es).toContain('- Fecha desconocida — Evento API [Q99]')
  // Date-only updatedAt on filing day is deduplicated as not a silent update.
  expect(es).not.toContain('Registro API actualizado')

  const sameDay = shareTimeline(row, {
    lang: 'en',
    zone: 'UTC',
    now: new Date('2026-01-10T12:00:00Z'),
  })
  expect(sameDay).toContain('Filed: 2026-01-10 (today)')
  expect(shareZones.map((z) => z.id)).toEqual([
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
  ])
})

it('leads backdated API events by their updated timestamp and preserves same-day office transition order', () => {
  const first = start(
    read(
      {
        submissionDate: '2026-11-18',
        updatedAtTimestamp: '2026-12-25T02:29:00Z',
        notices: [],
        evidenceRequests: [],
        events: [
          {
            eventId: 'e1',
            eventCode: 'FTA0',
            eventTimestamp: '2026-12-07T21:07:00Z',
            updatedAtTimestamp: '2026-12-24T00:40:00Z',
          },
          {
            eventId: 'e2',
            eventCode: 'FTA0',
            eventTimestamp: '2026-12-07T21:07:00Z',
          },
        ],
      },
      {
        jurisdiction: 'NBC',
        jurisdictionDescription: 'National Benefits Center',
        historicalCaseStatuses: [],
      },
    ),
    Date.parse('2026-12-01T10:00:00Z'),
  )
  const secondMove = reconcile(
    first,
    read(first.detail.last!.value, {
      ...first.status.last!.value,
      jurisdiction: 'NSC',
      jurisdictionDescription: 'Nebraska Service Center',
    }),
    Date.parse('2026-12-10T10:00:00Z'),
  )
  const thirdMove = reconcile(
    secondMove,
    read(first.detail.last!.value, {
      ...first.status.last!.value,
      jurisdiction: 'TSC',
      jurisdictionDescription: 'Texas Service Center',
    }),
    Date.parse('2026-12-10T16:00:00Z'),
  )

  const text = shareTimeline(thirdMove, {
    lang: 'en',
    zone: 'UTC',
    now: new Date('2026-12-25T12:00:00Z'),
  })
  const lines = text.split('\n')
  const firstOfficeIdx = lines.findIndex((l) =>
    l.includes('National Benefits Center (NBC) → Nebraska Service Center (NSC)'),
  )
  const secondOfficeIdx = lines.findIndex((l) =>
    l.includes('Nebraska Service Center (NSC) → Texas Service Center (TSC)'),
  )
  expect(firstOfficeIdx).toBeGreaterThan(-1)
  expect(secondOfficeIdx).toBeGreaterThan(firstOfficeIdx)

  const dec7Idx = lines.indexOf(
    '- 2026-12-07 21:07 UTC (+19d) — API event [FTA0]: Database checks received',
  )
  const dec24Idx = lines.indexOf(
    '- 2026-12-24 00:40 UTC (+36d) — API event [FTA0]: Database checks received (event: 2026-12-07 21:07 UTC)',
  )
  const dec25Idx = lines.indexOf(
    '- 2026-12-25 02:29 UTC (+37d) — API record updated (no status change)',
  )
  expect(dec7Idx).toBeGreaterThan(-1)
  expect(dec24Idx).toBeGreaterThan(secondOfficeIdx)
  expect(dec25Idx).toBeGreaterThan(dec24Idx)
})

it('deduplicates API updates that coincide with an API event timestamp', () => {
  const row = start(
    read({
      updatedAtTimestamp: '2026-07-09T21:58:24.159Z',
      events: [
        {
          eventCode: 'FTA0',
          eventTimestamp: '2026-07-09T21:58:24.159Z',
        },
      ],
    }),
  )
  const text = shareTimeline(row, {
    lang: 'en',
    zone: 'UTC',
    now: new Date('2026-08-10T12:00:00Z'),
  })
  expect(text).toContain('Last API update: 2026-07-09 21:58 UTC')
  expect(text).not.toContain('API record updated (no status change)')
})

it('never leaks receipt numbers, labels, free text, filenames, or opaque IDs for arbitrary inputs', () => {
  fc.assert(
    fc.property(fc.string(), (text) => {
      const secret = `SECRET_TOKEN_${text}`
      const data = sample()
      const row = reconcile(
        blank({ receipt, nickname: secret, group: secret, inquiry: '2026-10-15' }),
        {
          detail: {
            ok: true,
            value: endpoints.detail.parse({
              data: {
                ...data.detail,
                notices: [{ ...data.detail.notices[0], noticeText: secret, letterId: secret }],
                evidenceRequests: [{ ...data.detail.evidenceRequests[0], requestId: secret }],
                events: [{ ...data.detail.events[0], eventId: secret }],
              },
            }),
          },
          status: {
            ok: true,
            value: endpoints.status.parse({
              data: {
                ...data.status,
                statusText: secret,
                statusTextSpanish: secret,
              },
            }),
          },
          documents: {
            ok: true,
            value: [{ ...data.documents[0]!, fileName: secret, contentId: secret, type: secret }],
          },
        },
        50,
      )
      const output = shareTimeline(row, {
        lang: 'en',
        zone: 'UTC',
        now: new Date('2026-08-10T12:00:00Z'),
      })
      expect(output).not.toContain('SECRET_TOKEN')
      expect(output).not.toContain(receipt)
    }),
    { numRuns: 100 },
  )
})
