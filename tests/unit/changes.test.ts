import * as fc from 'fast-check'
import { beforeEach, expect, it } from 'vitest'
import { diff, reconcile } from '../../src/domain/changes'
import { blank, type Entry, type Readings, safeForm, unread } from '../../src/domain/model'
import { actions, evidenceState } from '../../src/domain/summary'
import { timeline } from '../../src/domain/timeline'
import { receipt, sample } from '../data'

function readings(record = sample()): Readings {
  return {
    detail: { ok: true, value: record.detail },
    status: { ok: true, value: record.status },
    documents: { ok: true, value: record.documents },
  }
}
let original: Entry
beforeEach(() => {
  original = reconcile(
    blank({ receipt, nickname: 'Private', group: 'Private', inquiry: '' }),
    readings(),
    10,
  )
})

it.each<[string, (r: ReturnType<typeof sample>) => void]>([
  [
    'action',
    (r) => {
      r.detail.actionRequired = true
    },
  ],
  [
    'closed',
    (r) => {
      r.detail.closed = true
    },
  ],
  [
    'appointment',
    (r) => {
      r.detail.notices[0]!.appointmentDateTime = '2099-04-06'
    },
  ],
  [
    'request',
    (r) => {
      r.detail.evidenceRequests[0]!.responseCount = 1
    },
  ],
  [
    'request',
    (r) => {
      r.detail.evidenceRequests.push({ ...r.detail.evidenceRequests[0]!, noticeId: 'another' })
    },
  ],
  [
    'event',
    (r) => {
      r.detail.events.push({ ...r.detail.events[0]!, eventId: 'new', eventCode: 'ZZZ' })
    },
  ],
  [
    'office',
    (r) => {
      r.status.jurisdictionDescription = 'New office'
    },
  ],
  [
    'status',
    (r) => {
      r.status.statusTitle = 'New title'
    },
  ],
  [
    'wording',
    (r) => {
      r.status.statusText = 'Only the message changed'
    },
  ],
  [
    'wording',
    (r) => {
      r.status.statusTextSpanish = 'Nuevo mensaje'
    },
  ],
  [
    'document',
    (r) => {
      r.documents[0]!.contentId = 'replacement'
    },
  ],
  [
    'document',
    (r) => {
      r.documents.push({ ...r.documents[0]! })
    },
  ],
  [
    'history',
    (r) => {
      r.status.historicalCaseStatuses[0]!.statusTitle = 'Revised'
    },
  ],
  [
    'updated',
    (r) => {
      r.detail.updatedAtTimestamp = '2026-10-01T11:11:11Z'
    },
  ],
  [
    'premium',
    (r) => {
      r.detail.isPremiumProcessed = true
    },
  ],
  [
    'refund',
    (r) => {
      r.status.isPremiumRefunded = true
    },
  ],
])('captures exactly one %s change and preserves it across subsequent checks', (kind, mutate) => {
  const next = sample()
  mutate(next)
  expect(original.journal).toEqual([])
  const changed = reconcile(original, readings(next), 20)
  expect(changed.journal).toEqual([
    { at: 20, number: 1, changes: [expect.objectContaining({ kind })] },
  ])
  const same = reconcile(changed, readings(next), 30)
  expect(unread(same)).toBe(1)
  expect(unread({ ...same, seen: 1 })).toBe(0)
})

it('retains the last successful snapshot per section, even when another section returns an empty list', () => {
  const row = reconcile(
    original,
    {
      ...readings(),
      detail: { ok: false, error: 'unavailable' },
      documents: { ok: true, value: [] },
    },
    35,
  )
  expect(row.detail.last?.at).toBe(10)
  expect(row.detail.error).toBe('unavailable')
  expect(row.status.last?.at).toBe(35)
  expect(row.documents.last?.value).toEqual([])
  expect(actions(row, new Date('2026-10-04'))).toContainEqual({
    kind: 'appointment',
    date: '2099-01-14',
    stale: true,
  })
  expect(row.journal[0]?.changes).toEqual([
    {
      kind: 'documentMissing',
      before: sample().documents[0]?.fileName,
      document: { previous: sample().documents[0] },
    },
  ])
  expect(reconcile(row, readings(), 55).detail.error).toBeUndefined()
})

it('separates events from dates of observation, and treats unknown codes literally', () => {
  const s = sample()
  s.detail.events[0]!.eventCode = 'toString'
  const row = reconcile(original, readings(s), 77)
  const event = timeline(row, 'en').find((x) => x.code === 'toString')
  expect(event).toMatchObject({
    title: 'Untranslated event',
    date: '2026-07-09T21:58:24.159Z',
    recorded: '2026-07-10T01:00:00Z',
  })
  expect(row.journal[0]?.at).toBe(77)
  expect(evidenceState({ responseCount: 1, isRespondedTo: false })).toBe('conflict')
  expect(evidenceState({ responseCount: 1 })).toBe('recorded')
  expect(evidenceState({})).toBe('unknown')
})

it('treats repeated filenames as a multiset independent of order', () => {
  fc.assert(
    fc.property(fc.array(fc.integer({ min: 1, max: 7 }), { maxLength: 24 }), (ids) => {
      const s = sample()
      s.documents = ids.map((id) => ({ ...s.documents[0]!, contentId: String(id) }))
      const originalRow = reconcile(
        blank({ receipt, nickname: '', group: '', inquiry: '' }),
        readings(s),
        1,
      )
      const copy = structuredClone(s)
      copy.documents.reverse()
      expect(diff(originalRow, readings(copy))).toEqual([])
      copy.documents.push(sample().documents[0]!)
      expect(diff(originalRow, readings(copy))).toHaveLength(1)
    }),
    { numRuns: 250 },
  )
})

it('never erases good data on an unavailable response or marks stale sources up to date', () => {
  const error = { ok: false as const, error: 'network' as const }
  const failed = reconcile(original, { status: error, detail: error, documents: error }, 20)
  expect(failed.journal).toHaveLength(0)
  for (const key of ['detail', 'status', 'documents'] as const) {
    expect(failed[key]).toEqual({ last: original[key].last, error: 'network', attemptedAt: 20 })
  }
})
it('records new, revised and undated notices independently of case timestamps', () => {
  const detail = sample().detail
  const readings2: Readings = {
    ...readings(),
    detail: {
      ok: true,
      value: {
        ...detail,
        updatedAtTimestamp: '2026-12-22',
        notices: [
          ...detail.notices,
          { actionType: 'Interview', generationDate: '2026-11-10' },
          { generationDate: '2026-09-14' },
          { actionType: 'Visit', appointmentDateTime: '2026-11-20' },
        ],
        events: [...detail.events, { eventCode: 'ABC', eventDateTime: '2026-01-23' }],
        evidenceRequests: [...detail.evidenceRequests, { actionType: 'Evidence' }],
      },
    },
  }
  const row = reconcile(original, readings2, 23)
  expect(row.journal).toMatchObject([
    {
      number: 1,
      at: 23,
      changes: [
        { kind: 'request', after: '{"actionType":"Evidence"}' },
        { kind: 'notice', after: 'Interview' },
        { kind: 'notice', after: '2026-09-14' },
        { kind: 'appointment', after: '2026-11-20' },
        {
          kind: 'event',
          after: 'ABC',
          fields: [
            { key: 'eventCode', after: 'ABC' },
            { key: 'eventDateTime', after: '2026-01-23' },
          ],
        },
        { kind: 'updated', before: detail.updatedAtTimestamp, after: '2026-12-22' },
      ],
    },
  ])
  expect(diff(row, readings2)).toEqual([])
  const shuffled = structuredClone(readings2)
  const d = shuffled.detail
  if (!d.ok) throw new Error('Expected a sample')
  d.value.notices?.reverse()
  d.value.evidenceRequests?.reverse()
  expect(diff(row, shuffled)).toEqual([])
})
it('keeps all simultaneous changes to the status and the independent case timestamp', () => {
  const s = sample()
  s.status.statusTitle = 'New title'
  s.status.statusTitleSpanish = 'Otro título'
  s.status.statusText = 'New explanation'
  s.status.currentActionCode = 'H001'
  s.status.currentActionCodeDate = '2026-08-06'
  s.detail.updatedAtTimestamp = '2026-09-12T01:00:00Z'
  const row = reconcile(original, readings(s), 20)
  expect(row.journal).toMatchObject([
    {
      at: 20,
      number: 1,
      changes: [
        {
          kind: 'status',
          before: 'Case Is Being Actively Reviewed',
          after: 'New title',
          fields: [
            { key: 'statusTitle', after: 'New title' },
            { key: 'statusTitleSpanish', after: 'Otro título' },
            { key: 'currentActionCode', before: 'FTA0', after: 'H001' },
            { key: 'currentActionCodeDate', after: '2026-08-06' },
            { key: 'statusText', after: 'New explanation' },
          ],
        },
        { kind: 'updated', source: 'detail', after: '2026-09-12T01:00:00Z' },
      ],
    },
  ])
  const next = structuredClone(s)
  next.detail.actionRequired = true
  const row2 = reconcile(row, readings(next), 21)
  expect(row2.journal[0]).toMatchObject({
    at: 21,
    number: 2,
    changes: [{ kind: 'action', before: 'false', after: 'true' }],
  })
  expect(unread(row2)).toBe(3)
})
it('keeps changes for secondary status fields and documents lacking identifiers', () => {
  const prev: Readings = {
    detail: {
      ok: true,
      value: { receiptNumber: receipt, updatedAt: '2026-05-03', submissionTimestamp: '2026-04-02' },
    },
    status: {
      ok: true,
      value: {
        receiptNumber: receipt,
        jurisdiction: 'A',
        statusTitleSpanish: 'Uno',
        historicalCaseStatuses: [],
        isPremiumProcessed: false,
      },
    },
    documents: { ok: true, value: [{ fileName: 'same.pdf', createDate: '2026-01-01' }] },
  }
  const old = reconcile(blank({ receipt, nickname: '', group: '', inquiry: '' }), prev, 40)
  const next: Readings = {
    detail: { ok: true, value: { receiptNumber: receipt, submissionTimestamp: '2026-04-01' } },
    status: {
      ok: true,
      value: {
        receiptNumber: receipt,
        jurisdiction: 'B',
        statusTitleSpanish: 'Dos',
        historicalCaseStatuses: [{ date: '2026-05-04' }],
        isPremiumProcessed: true,
      },
    },
    documents: {
      ok: true,
      value: [{ fileName: 'same.pdf', createDate: '2026-01-02' }, { type: 'New notice' }],
    },
  }
  expect(diff(old, next)).toMatchObject([
    { kind: 'status', before: 'Uno', after: 'Dos' },
    { kind: 'office', before: 'A', after: 'B' },
    { kind: 'premium', source: 'status', before: 'false', after: 'true' },
    { kind: 'history', after: '2026-05-04' },
    {
      kind: 'document',
      before: 'same.pdf',
      after: 'same.pdf',
      document: {
        previous: { fileName: 'same.pdf', createDate: '2026-01-01' },
        current: { fileName: 'same.pdf', createDate: '2026-01-02' },
      },
    },
    { kind: 'document', after: 'New notice', document: { current: { type: 'New notice' } } },
    { kind: 'submitted', before: '2026-04-02', after: '2026-04-01' },
  ])
})

it('allows only a complete form identifier and tolerates missing collections in a report', () => {
  for (const code of [
    'I-485J',
    'DS-160',
    'I-90',
    'N-400',
    'I-130A',
    'I-821D',
    'I-765 SECRET',
    'PRIVATE I-485',
    'I-485-012',
  ]) {
    const row = {
      ...original,
      detail: { last: { at: 1, value: { receiptNumber: receipt, formType: code } } },
    }
    expect(safeForm(row)).toBe(code.includes(' ') || code.endsWith('-012') ? undefined : code)
  }
})
