import * as fc from 'fast-check'
import { beforeEach, expect, it } from 'vitest'
import { diff, reconcile } from '../../src/domain/changes'
import { blank, type Entry, type Readings, unread } from '../../src/domain/model'
import { report } from '../../src/domain/report'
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

it('masked reports never carry source text, IDs, labels or journal contents', () => {
  fc.assert(
    fc.property(fc.string(), (text) => {
      const secret = `SECRET_PERSON_${text}`
      const s = sample()
      s.status.statusText = secret
      s.status.statusTitleSpanish = secret
      s.detail.formType = secret
      s.documents[0]!.fileName = secret
      const row = reconcile({ ...original, nickname: secret, group: secret }, readings(s), 50)
      const masked = JSON.stringify(report([row], false))
      expect(masked).not.toContain('SECRET_PERSON')
      expect(masked).not.toContain(receipt)
      expect(JSON.stringify(report([row], true))).toContain('SECRET_PERSON')
    }),
  )
})

it('exports only the complete expected summary and preserves all records in the private copy', () => {
  const data = sample()
  const empty = blank({
    receipt: 'LIN*000000009',
    nickname: 'Second',
    group: 'test',
    inquiry: '2026-10-15',
  })
  const summary = {
    case: 1,
    form: 'I-485',
    filed: '2026-05-04',
    actionRequired: false,
    closed: false,
    notices: 1,
    evidenceRequests: 1,
    documents: 1,
    unread: 0,
    sources: ['detail', 'status', 'documents'].map((name) => ({
      name,
      lastSuccess: '1970-01-01T00:00:00.010Z',
      available: true,
    })),
  }
  const missing = {
    case: 2,
    form: undefined,
    filed: undefined,
    actionRequired: undefined,
    closed: undefined,
    notices: undefined,
    evidenceRequests: undefined,
    documents: undefined,
    unread: 0,
    sources: ['detail', 'status', 'documents'].map((name) => ({
      name,
      lastSuccess: null,
      available: false,
    })),
  }
  expect(report([original, empty], false)).toStrictEqual([summary, missing])
  expect(report([original, empty], true)).toStrictEqual([
    {
      ...summary,
      record: {
        receipt,
        nickname: 'Private',
        group: 'Private',
        inquiry: '',
        archived: false,
        details: data.detail,
        status: data.status,
        documents: data.documents,
        savedNotices: undefined,
        initialOffice: { value: 'National Benefits Center (NBC)', at: 10 },
        earlierStatuses: undefined,
        omittedStatus: undefined,
        omittedDetail: undefined,
        events: [{ event: data.detail.events[0], firstSeenAt: 10 }],
        history: [],
      },
    },
    {
      ...missing,
      record: {
        receipt: empty.receipt,
        nickname: 'Second',
        group: 'test',
        inquiry: '2026-10-15',
        archived: false,
        details: undefined,
        status: undefined,
        documents: undefined,
        savedNotices: undefined,
        initialOffice: undefined,
        earlierStatuses: undefined,
        omittedStatus: undefined,
        omittedDetail: undefined,
        events: [],
        history: [],
      },
    },
  ])
})
it('never erases good data on an unavailable response or marks stale sources up to date', () => {
  const error = { ok: false as const, error: 'network' as const }
  const failed = reconcile(original, { status: error, detail: error, documents: error }, 20)
  expect(report([failed], false)[0]?.sources).toEqual(
    ['detail', 'status', 'documents'].map((name) => ({
      name,
      lastSuccess: '1970-01-01T00:00:00.010Z',
      available: false,
    })),
  )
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
    const [summary] = report([row], false)
    expect(summary?.form).toBe(code.includes(' ') || code.endsWith('-012') ? undefined : code)
    expect(summary?.notices).toBeUndefined()
    expect(summary?.evidenceRequests).toBeUndefined()
  }
})
