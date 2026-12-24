import * as fc from 'fast-check'
import { expect, it } from 'vitest'
import { diff, reconcile } from '../../src/domain/changes'
import { blank, type Readings, unread } from '../../src/domain/model'
import { report } from '../../src/domain/report'
import { type Detail, endpoints, type Status } from '../../src/domain/schema'
import { timeline } from '../../src/domain/timeline'
import { receipt, sample } from '../data'

function read(detail: Partial<Detail> = {}, status: Partial<Status> = {}): Readings {
  const data = sample()
  return {
    detail: { ok: true, value: endpoints.detail.parse({ data: { ...data.detail, ...detail } }) },
    status: { ok: true, value: endpoints.status.parse({ data: { ...data.status, ...status } }) },
    documents: { ok: true, value: data.documents },
  }
}
function start(data: Readings = read()) {
  return reconcile(blank({ receipt, nickname: '', group: '', inquiry: '' }), data, 10)
}

it('shows repeated and untitled status records alongside every event, with exact times', () => {
  const history = {
    date: '07-09-2026 17:58:24',
    actionCode: 'FTA0',
    statusTitle: sample().status.statusTitle,
  }
  const event = sample().detail.events[0]!
  const row = start(
    read(
      {
        events: [
          event,
          event,
          {
            eventCode: 'Q9',
            eventTimestamp: 'bad',
            eventDateTime: '2026-02-03',
            updatedAt: '2026-05-01',
          },
          { eventId: 'untranslated', createdAt: '2025-02-03' },
          { eventCode: 'NEW', eventDescription: '<b>Original wording</b>', jurisdiction: 'ABC' },
        ],
      },
      {
        historicalCaseStatuses: [
          history,
          history,
          { actionCode: 'ZZZ' },
          { date: '2025-01-01' },
          { description: '<span>Alternate text</span>' },
        ],
      },
    ),
  )
  expect(unread(row)).toBe(0)
  const rows = timeline(row, 'en')
  const status = rows.filter((r) => r.kind === 'status')
  expect(status).toHaveLength(6)
  expect(status.filter((r) => r.code === 'FTA0')).toHaveLength(3)
  expect(status.find((r) => r.code === 'ZZZ')?.title).toBe('Status without a title')
  expect(status.some((r) => r.title === 'Alternate text')).toBe(true)
  const events = rows.filter((r) => r.kind === 'event')
  expect(events).toHaveLength(5)
  expect(events.filter((r) => r.code === 'FTA0')).toHaveLength(2)
  expect(events.find((r) => r.code === 'FTA0')?.fields).toContainEqual(
    expect.objectContaining({ key: 'eventTimestamp', after: event.eventTimestamp }),
  )
  expect(events.find((r) => r.code === 'Q9')).toMatchObject({
    date: '2026-02-03',
    updated: '2026-05-01',
  })
  expect(events.find((r) => r.code === 'NEW')).toMatchObject({
    title: 'Original wording',
    office: 'ABC',
  })
  expect(events.find((r) => !r.code)).toMatchObject({ recorded: '2025-02-03', firstSeenAt: 10 })
  expect(
    timeline({ ...row, observedEvents: [] }, 'es').filter((r) => r.kind === 'event'),
  ).toHaveLength(5)
})

it('records code-only office changes, name changes and returns across unavailable and partial responses', () => {
  const a = start()
  const gap = reconcile(a, { ...read(), status: { ok: false, error: 'network' } }, 20)
  const omitted = reconcile(gap, read({}, { jurisdiction: null, jurisdictionDescription: '' }), 30)
  expect(omitted.journal).toHaveLength(0)
  expect(omitted.status.last?.value.jurisdiction).toBeNull()
  expect(diff(omitted, read())).toEqual([])
  const b = reconcile(omitted, read({}, { jurisdiction: 'NSC' }), 40)
  const revised = reconcile(
    b,
    read({}, { jurisdiction: 'NSC', jurisdictionDescription: 'Nebraska Service Center' }),
    50,
  )
  const back = reconcile(revised, read(), 60)
  const rows = timeline({ ...back, seen: 3 }, 'en').filter((r) => r.kind === 'office')
  expect(rows.map((r) => [r.observedAt, r.description])).toEqual([
    [60, 'Nebraska Service Center (NSC) → National Benefits Center (NBC)'],
    [50, 'National Benefits Center (NSC) → Nebraska Service Center (NSC)'],
    [40, 'National Benefits Center (NBC) → National Benefits Center (NSC)'],
  ])
  expect(rows.every((r) => !r.date && !r.unread)).toBe(true)
  expect(diff(back, read())).toEqual([])
  expect(JSON.stringify(report([back], false))).not.toMatch(/Nebraska|NSC|NBC/)
  expect(JSON.stringify(report([back], true))).toContain('Nebraska Service Center (NSC)')
  const codeOnly = reconcile(
    a,
    read({}, { jurisdiction: 'ABC', jurisdictionDescription: null }),
    70,
  )
  expect(codeOnly.journal[0]?.changes[0]?.after).toBe('ABC')
  expect(codeOnly.omittedStatus?.jurisdictionDescription).toBeUndefined()
  expect(diff(codeOnly, read({}, { jurisdiction: 'ABC', jurisdictionDescription: null }))).toEqual(
    [],
  )
})

it('recovers existing office changes without inventing a first report or a transfer date', () => {
  const old = {
    ...start(),
    initialOffice: undefined,
    journal: [
      { at: 8, number: 1, changes: [{ kind: 'office' as const, before: 'NSC', after: 'NBC' }] },
    ],
  }
  expect(timeline(old, 'en').filter((r) => r.kind === 'office')).toMatchObject([
    { description: 'NSC → NBC', observedAt: 8 },
  ])
  expect(report([old], true)[0]).toMatchObject({ record: { initialOffice: undefined } })
  expect(report([{ ...old, journal: [] }], true)[0]).toMatchObject({
    record: { initialOffice: { at: 10, value: 'National Benefits Center (NBC)' } },
  })
  const initial = start(read({}, { jurisdiction: undefined, jurisdictionDescription: undefined }))
  expect(timeline(initial, 'es').some((r) => r.kind === 'office')).toBe(false)
  const found = reconcile(initial, read(), 20)
  expect(found.initialOffice).toEqual({ at: 20, value: 'National Benefits Center (NBC)' })
  expect(report([found], true)[0]).toMatchObject({ record: { initialOffice: found.initialOffice } })
  expect(report([found], false)[0]).not.toHaveProperty('record')
  expect(timeline(found, 'es').some((r) => r.kind === 'office')).toBe(false)
  expect(unread(found)).toBe(0)
})

it('keeps the first office and newly supplied details out of the change history', () => {
  const nameOnly = start(read({}, { jurisdiction: null }))
  const codeOnly = start(read({}, { jurisdictionDescription: null }))
  for (const first of [nameOnly, codeOnly]) {
    const filled = reconcile(first, read(), 20)
    expect(filled.journal).toEqual([])
    expect(timeline(filled, 'en').filter((r) => r.kind === 'office')).toEqual([])
    const moved = reconcile(
      filled,
      read({}, { jurisdiction: 'NSC', jurisdictionDescription: 'Nebraska Service Center' }),
      30,
    )
    expect(timeline(moved, 'en').filter((r) => r.kind === 'office')).toMatchObject([
      {
        observedAt: 30,
        description: 'National Benefits Center (NBC) → Nebraska Service Center (NSC)',
        unread: true,
      },
    ])
  }
  const disjoint = reconcile(
    nameOnly,
    read({}, { jurisdiction: 'NSC', jurisdictionDescription: null }),
    40,
  )
  expect(disjoint.journal).toEqual([])
  expect(disjoint.omittedStatus?.jurisdictionDescription).toBeUndefined()
})

it('preserves old event values on revision and stable occurrence times when repeated IDs are reordered', () => {
  const original = sample().detail.events[0]!
  const other = { ...original, eventCode: 'NEW', updatedAtTimestamp: '2026-05-03T08:00:00.111Z' }
  const updated = { ...other, updatedAtTimestamp: '2026-05-03T08:00:00.112Z' }
  const first = start()
  const two = reconcile(first, read({ events: [other, original] }), 20)
  expect(two.observedEvents?.map((e) => e.firstSeenAt)).toEqual([20, 10])
  expect(diff(two, read({ events: [original, other] }))).toEqual([])
  const changed = reconcile(two, read({ events: [original, updated] }), 30)
  expect(changed.journal[0]?.changes).toMatchObject([
    {
      kind: 'eventUpdated',
      recordId: original.eventId,
      before: 'NEW',
      after: 'NEW',
      fields: [
        {
          key: 'updatedAtTimestamp',
          before: other.updatedAtTimestamp,
          after: updated.updatedAtTimestamp,
        },
      ],
    },
  ])
  expect(changed.observedEvents?.map((e) => e.firstSeenAt)).toEqual([10, 20])
  const gap = reconcile(changed, read({ events: null }), 40)
  expect(gap.journal).toEqual(changed.journal)
  const one = reconcile(gap, read({ events: [updated] }), 50)
  expect(one.journal[0]?.changes).toMatchObject([{ kind: 'eventMissing', before: 'FTA0' }])
  expect(diff(one, read({ events: [updated] }))).toEqual([])
  expect(diff(one, read({ events: [updated, original] }))).toMatchObject([
    { kind: 'eventRestored', after: 'FTA0' },
  ])
  expect(timeline(one, 'en').filter((r) => r.kind === 'event' && r.previous)).toMatchObject([
    { code: 'FTA0', firstSeenAt: 10 },
  ])
})

it('never loses distinct occurrences to a shared ID or changes the case on a pure reorder', () => {
  fc.assert(
    fc.property(fc.array(fc.integer({ min: 0, max: 6 }), { maxLength: 20 }), (codes) => {
      const events = codes.map((n) => ({
        eventId: 'same',
        eventCode: String(n),
        eventDateTime: '2026-05-01',
      }))
      const current = start(read({ events }))
      const reversed = reconcile(current, read({ events: [...events].reverse() }), 20)
      expect(reversed.journal).toEqual([])
      expect(timeline(reversed, 'en').filter((r) => r.kind === 'event')).toHaveLength(codes.length)
      expect(reversed.observedEvents?.every((x) => x.firstSeenAt === 10)).toBe(true)
    }),
    { numRuns: 120 },
  )
})

it('shows dated milestones and records every supported field change without using a gap as a disappearance', () => {
  const request = { ...sample().detail.evidenceRequests[0]!, latestResponseDate: '2026-08-16' }
  const original = start(read({ evidenceRequests: [request], cmsFailure: false }))
  const gap = reconcile(
    original,
    read({ events: null, notices: null, evidenceRequests: null }, { historicalCaseStatuses: null }),
    20,
  )
  expect(gap.journal).toEqual([])
  const rows = timeline(gap, 'en')
  for (const date of [
    '2026-05-04',
    '2026-08-04T09:00:00Z',
    '2099-01-14',
    '2026-08-02',
    '2099-01-24',
    '2026-08-16',
    '05-04-2026 00:00:00',
  ])
    expect(rows.map((x) => x.date)).toContain(date)
  const next = read(
    {
      formName: 'Revised',
      elisChannelType: 'Other',
      cmsFailure: true,
      ackedByAdjudicatorAndCms: true,
      updatedAt: '2026-09-03',
      evidenceRequests: [],
      events: [],
      notices: [],
    },
    { historicalCaseStatuses: [] },
  )
  const changed = reconcile(gap, next, 30)
  const changes = changed.journal[0]!.changes
  expect(changes.map((c) => c.kind)).toEqual([
    'historyMissing',
    'form',
    'channel',
    'indicator',
    'requestMissing',
    'noticeMissing',
    'eventMissing',
    'updated',
  ])
  expect(changes.find((c) => c.kind === 'indicator')?.fields).toEqual([
    { key: 'ackedByAdjudicatorAndCms', after: 'true' },
    { key: 'cmsFailure', before: 'false', after: 'true' },
  ])
  expect(timeline(changed, 'en').filter((r) => r.change)).toHaveLength(changes.length)
  expect(diff(changed, next)).toEqual([])
})

it('keeps dated statuses when the portal replaces its history and does not multiply them on return', () => {
  const history = [
    { date: '2026-01-15', actionCode: 'A', statusTitleSpanish: 'Recibido', jurisdiction: 'ABC' },
    { date: '2026-02-11', actionCode: 'B' },
  ]
  const original = start(read({}, { historicalCaseStatuses: history }))
  const changed = reconcile(
    original,
    read(
      {},
      {
        currentActionCode: 'C',
        currentActionCodeDate: '2026-09-07',
        statusTitle: 'Changed',
        historicalCaseStatuses: [
          { date: '2026-02-11', actionCode: 'B', statusTitle: 'Revised B' },
          { date: '2026-05-05', actionCode: 'D' },
        ],
      },
    ),
    200,
  )
  const journal = changed.journal[0]!.changes
  expect(journal.filter((c) => c.kind.startsWith('history'))).toMatchObject([
    { kind: 'history', before: 'B', after: 'Revised B' },
    { kind: 'history', before: undefined, after: 'D' },
    { kind: 'historyMissing', before: 'Recibido' },
  ])
  const rows = timeline(changed, 'es').filter((r) => r.kind === 'status')
  expect(rows.some((r) => r.office === 'ABC' && r.date === '2026-01-15' && r.previous)).toBe(true)
  expect(rows.some((r) => r.code === 'FTA0' && r.previous)).toBe(true)
  const returned = reconcile(changed, read({}, { historicalCaseStatuses: history }), 300)
  const repeat = reconcile(returned, read({}, { historicalCaseStatuses: history }), 400)
  expect(timeline(repeat, 'es').filter((r) => r.office === 'ABC')).toHaveLength(1)
  expect(repeat.earlierStatuses).toEqual(returned.earlierStatuses)
})

it('preserves simultaneous changes to form, dates, filing indicators and mailing preferences over two gaps', () => {
  const original = start(
    read({
      nonElisPaperFiled: true,
      noticeMailingPrefIndicator: true,
      docMailingPrefIndicator: true,
      areAllGroupStatusesComplete: false,
      areAllGroupMembersAuthorizedForTravel: false,
    }),
  )
  const missingData = read(
    { nonElisPaperFiled: null, notices: null },
    { jurisdiction: null, jurisdictionDescription: null },
  )
  const gap = reconcile(reconcile(original, missingData, 15), missingData, 16)
  expect(gap.journal).toEqual([])
  expect(gap.omittedStatus?.jurisdiction).toBe('NBC')
  expect(gap.omittedDetail?.nonElisPaperFiled).toBe(true)
  expect(gap.omittedDetail?.notices).toBeUndefined()
  const data = read(
    {
      formType: 'I-765',
      submissionDate: '2026-02-01',
      nonElisPaperFiled: false,
      noticeMailingPrefIndicator: false,
      docMailingPrefIndicator: false,
      areAllGroupStatusesComplete: true,
      areAllGroupMembersAuthorizedForTravel: true,
    },
    { formType: 'I-765' },
  )
  if (!data.status.ok) throw new Error('Missing test status')
  data.status.value.submittedDate = '2026-02-01'
  data.status.value.modifiedDate = '2026-06-05'
  const next = reconcile(gap, data, 20)
  expect(next.journal[0]!.changes.map((c) => [c.kind, c.source])).toEqual([
    ['form', 'status'],
    ['updated', 'status'],
    ['submitted', 'status'],
    ['submitted', 'detail'],
    ['form', 'detail'],
    ['indicator', 'detail'],
  ])
  expect(next.journal[0]!.changes.at(-1)?.fields).toEqual([
    { key: 'nonElisPaperFiled', before: 'true', after: 'false' },
    { key: 'noticeMailingPrefIndicator', before: 'true', after: 'false' },
    { key: 'docMailingPrefIndicator', before: 'true', after: 'false' },
    { key: 'areAllGroupStatusesComplete', before: 'false', after: 'true' },
    { key: 'areAllGroupMembersAuthorizedForTravel', before: 'false', after: 'true' },
  ])
  expect(diff(next, data)).toEqual([])
  expect(next.omittedDetail).toBeUndefined()
  expect(next.omittedStatus).toBeUndefined()
})

it('keeps evidence and notices paired by ID when several records change order and content', () => {
  const date = '2026-09-18'
  const byLetter = { letterId: 'A', actionType: 'Visit', appointmentDateTime: date }
  const byNotice = { noticeId: 'B', actionType: 'Interview', appointmentDateTime: date }
  const byRequest = { requestId: 'A', actionType: 'Evidence', responseCount: 0 }
  const byNoticeId = { noticeId: 'B', actionType: 'Evidence', responseCount: 1 }
  const first = start(
    read({
      notices: [byLetter, byNotice, { actionType: 'Old notice' }],
      evidenceRequests: [byRequest, byNoticeId, { actionType: 'Old request' }],
    }),
  )
  const requests = [
    { ...byNoticeId, responseCount: 2 },
    { ...byRequest, responseCount: 1 },
    { actionType: 'New request' },
  ]
  const notices = [
    { ...byNotice, actionType: 'Updated interview' },
    { ...byLetter, appointmentDateTime: '2026-10-12' },
    { actionType: 'New notice' },
  ]
  const changes = diff(first, read({ notices, evidenceRequests: requests }))
  expect(changes).toMatchObject([
    {
      kind: 'request',
      before: JSON.stringify(byNoticeId),
      fields: [{ key: 'responseCount', before: '1', after: '2' }],
    },
    {
      kind: 'request',
      before: JSON.stringify(byRequest),
      fields: [{ key: 'responseCount', before: '0', after: '1' }],
    },
    { kind: 'request', before: undefined, after: JSON.stringify(requests[2]) },
    { kind: 'requestMissing', before: '{"actionType":"Old request"}' },
    { kind: 'notice', before: 'Interview', after: 'Updated interview' },
    { kind: 'appointment', before: date, after: '2026-10-12' },
    { kind: 'notice', before: undefined, after: 'New notice' },
    { kind: 'noticeMissing', before: 'Old notice' },
  ])
  expect(
    diff(first, read({ notices: [], evidenceRequests: [] })).find((c) => c.kind === 'noticeMissing')
      ?.before,
  ).toBe('Visit · 2026-09-18')
})

it('recognizes the first populated lists after an incomplete initial snapshot', () => {
  const limited = start(
    read({ notices: null, events: null, evidenceRequests: null }, { historicalCaseStatuses: null }),
  )
  const next = reconcile(limited, read(), 20)
  expect(next.journal[0]!.changes.map((c) => c.kind)).toEqual([
    'history',
    'request',
    'appointment',
    'event',
  ])
  const prior = sample().detail.events[0]!
  const replace = diff(next, read({ events: [{ ...prior, eventId: 'replacement' }] }))
  expect(replace).toMatchObject([
    { kind: 'event', recordId: 'replacement' },
    { kind: 'eventMissing', recordId: 'sample-event' },
  ])
  expect(timeline(next, 'en').filter((r) => r.kind === 'event')).toMatchObject([
    { firstSeenAt: 20 },
  ])
})

it('orders an undated event by its recorded time while keeping the missing event date explicit', () => {
  const row = start(
    read({
      events: [
        { eventCode: 'XX1', eventDateTime: '2026-01-01' },
        { eventCode: 'XX2', createdAtTimestamp: '2026-05-03T11:12:13.141Z' },
        { eventCode: 'XX3', updatedAtTimestamp: '2026-03-01T01:00:00Z' },
        { eventCode: 'XX4', eventDateTime: '2026-06-30' },
        { eventCode: 'XX5' },
      ],
    }),
  )
  const events = timeline(row, 'en').filter((r) => r.kind === 'event')
  expect(events.map((r) => r.code)).toEqual(['XX4', 'XX2', 'XX3', 'XX1', 'XX5'])
  expect(events[1]?.date).toBeUndefined()
  expect(events[1]?.recorded).toBe('2026-05-03T11:12:13.141Z')
  expect(events.at(-1)?.firstSeenAt).toBe(10)
})

it('avoids labeling all past events with an ambiguous status code and keeps source wording intact', () => {
  const latest = sample().status
  const row = start(
    read(
      {
        events: [
          { eventId: '1', eventCode: 'SAME' },
          { eventId: '2', eventCode: 'SAME', eventDescription: 'Original event' },
        ],
      },
      {
        currentActionCode: 'SAME',
        historicalCaseStatuses: [{ actionCode: 'SAME', statusTitle: 'Earlier wording' }],
      },
    ),
  )
  const events = timeline(row, 'en').filter((r) => r.kind === 'event')
  expect(events.map((r) => r.title)).toEqual(['Untranslated event', 'Original event'])
  const status = timeline(row, 'es').find((r) => r.type === 'Estado actual')
  expect(status?.fields).toEqual(
    expect.arrayContaining([
      { key: 'actionCode', after: 'SAME' },
      { key: 'date', after: latest.currentActionCodeDate },
      { key: 'statusTitleSpanish', after: latest.statusTitleSpanish },
      { key: 'statusTextSpanish', after: latest.statusTextSpanish },
    ]),
  )
  expect(status?.title).toBe(latest.statusTitleSpanish)
})

it('preserves a status supplied with only text, a date or a code when the title is absent', () => {
  const missing = {
    statusTitle: null,
    statusTitleSpanish: null,
    statusText: null,
    statusTextSpanish: null,
    currentActionCode: null,
    currentActionCodeDate: null,
    historicalCaseStatuses: [],
  }
  for (const [key, value] of Object.entries({
    statusTitle: 'Title',
    statusTitleSpanish: 'Título',
    statusText: 'Words',
    statusTextSpanish: 'Texto',
    currentActionCode: 'CODE',
    currentActionCodeDate: '2026-01-01',
  })) {
    const row = start(read({}, { ...missing, [key]: value }))
    const statuses = timeline(row, 'en').filter((r) => r.kind === 'status')
    expect(statuses).toHaveLength(1)
    expect(statuses[0]?.fields?.[0]?.after).toBe(value)
  }
  const onlyOffice = start(
    read({}, { ...missing, jurisdiction: 'NBC', jurisdictionDescription: 'NBC' }),
  )
  const rows = timeline(onlyOffice, 'en')
  expect(rows.some((r) => r.kind === 'status')).toBe(false)
  expect(rows.some((r) => r.kind === 'office')).toBe(false)
  expect(onlyOffice.initialOffice?.value).toBe('NBC')
})

it('orders each event by its latest valid USCIS activity and preserves its actual occurrence', () => {
  const occurred = '2026-01-02T10:00:00Z'
  const recorded = '2026-01-10T01:30:00Z'
  const updated = '2026-01-12T02:00:00Z'
  const events = [
    {
      eventCode: 'A',
      eventTimestamp: occurred,
      createdAtTimestamp: occurred,
      updatedAtTimestamp: occurred,
    },
    { eventCode: 'B', eventTimestamp: '2026-01-07' },
    {
      eventCode: 'C',
      eventTimestamp: occurred,
      createdAtTimestamp: recorded,
      updatedAtTimestamp: '2026-01-09T20:30:00-05:00',
    },
    {
      eventCode: 'D',
      eventTimestamp: occurred,
      createdAtTimestamp: recorded,
      updatedAtTimestamp: updated,
    },
    {
      eventCode: 'E',
      eventTimestamp: '2026-01-08',
      updatedAtTimestamp: 'invalid',
      updatedAt: '2026-01-06',
    },
    { eventCode: 'F', eventTimestamp: 'invalid', updatedAtTimestamp: '2026-01-09' },
    { eventCode: 'G' },
  ]
  const rows = timeline(start(read({ events })), 'en').filter((row) => row.kind === 'event')
  expect(rows.map((row) => [row.code, row.eventTimes?.map((t) => t.kind)])).toEqual([
    ['D', ['updated', 'recorded', 'date']],
    ['C', ['recordedAndUpdated', 'date']],
    ['F', ['updated']],
    ['E', ['date', 'updated']],
    ['B', ['date']],
    ['A', ['date']],
    ['G', []],
  ])
  expect(rows[0]?.date).toBe(occurred)
  expect(rows[0]?.eventTimes?.map((t) => t.value)).toEqual([updated, recorded, occurred])
  expect(rows[1]?.fields).toContainEqual({
    key: 'updatedAtTimestamp',
    after: events[2]!.updatedAtTimestamp,
  })
})

it('distinguishes the event description from a status title matched by code', () => {
  const rows = timeline(
    start(
      read({
        events: [
          { eventCode: 'FTA0', eventDescription: 'A description supplied with this event' },
          { eventCode: 'FTA0' },
        ],
      }),
    ),
    'en',
  ).filter((r) => r.kind === 'event')
  expect(rows[0]?.title).toBe('A description supplied with this event')
  expect(rows[0]?.titleSource).toBeUndefined()
  expect(rows[1]).toMatchObject({
    type: 'Event',
    titleSource: 'status',
    title: sample().status.statusTitle,
  })
})
