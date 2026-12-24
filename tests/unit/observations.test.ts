import * as fc from 'fast-check'
import { expect, it } from 'vitest'
import { reconcile } from '../../src/domain/changes'
import { deliveryNumbers } from '../../src/domain/delivery'
import { documentChanges } from '../../src/domain/documents'
import { blank, type Readings, unread } from '../../src/domain/model'
import {
  matchingNotice,
  noticesOf,
  observeEvents,
  officeLabel,
  reportedOffice,
} from '../../src/domain/observations'
import { report } from '../../src/domain/report'
import { type Detail, type Documents, detail } from '../../src/domain/schema'
import { actions } from '../../src/domain/summary'
import { timeline } from '../../src/domain/timeline'
import { receipt, sample } from '../data'

const info = { receipt, nickname: '', group: '', inquiry: '' }
const source = sample()
function read(fields: Partial<Detail> = {}, docs: Documents = source.documents): Readings {
  return {
    status: { ok: true, value: source.status },
    detail: { ok: true, value: { ...source.detail, ...fields } },
    documents: { ok: true, value: docs },
  }
}
function baseline() {
  return reconcile(blank(info), read(), 10)
}

it('distinguishes a reported office from a saved office and never reuses a former office name for a new code', () => {
  const first = baseline()
  expect(reportedOffice()).toEqual({ office: undefined, saved: false })
  expect(reportedOffice(blank(info))).toEqual({ office: undefined, saved: false })
  expect(reportedOffice(first)).toEqual({ office: source.status, saved: false })
  expect(reportedOffice({ ...first, archived: true }).saved).toBe(true)
  const failed = reconcile(first, { ...read(), status: { ok: false, error: 'network' } }, 20)
  expect(reportedOffice(failed)).toEqual({ office: source.status, saved: true })
  const partial = { ...source.status, jurisdiction: null, jurisdictionDescription: null }
  const missing = reconcile(failed, { ...read(), status: { ok: true, value: partial } }, 30)
  expect(reportedOffice(missing).saved).toBe(true)
  expect(officeLabel(reportedOffice(missing).office)).toBe('National Benefits Center (NBC)')
  const transfer = reconcile(
    missing,
    { ...read(), status: { ok: true, value: { ...partial, jurisdiction: 'TSC' } } },
    40,
  )
  expect(reportedOffice(transfer).saved).toBe(false)
  expect(officeLabel(reportedOffice(transfer).office)).toBe('TSC')
  const gap = reconcile(transfer, { ...read(), status: { ok: true, value: partial } }, 50)
  expect(officeLabel(reportedOffice(gap).office)).toBe('TSC')
  expect(reportedOffice(gap).saved).toBe(true)
})

it('retains both versions by ID or a unique filename, even with other files of that name', () => {
  const a = {
    contentId: 'A',
    fileName: 'same.pdf',
    sourceType: 'USCIS Generated',
    type: 'Letter',
    createDate: '2026-01-01',
  }
  const b = { ...a, contentId: 'B' }
  const c = { ...a, contentId: 'C', createDate: '2026-01-02' }
  const first = reconcile(blank(info), read({}, [a, b]), 10)
  const second = reconcile(first, read({}, [c, b]), 30)
  expect(second.journal).toEqual([
    {
      at: 30,
      number: 1,
      changes: [
        {
          kind: 'document',
          before: 'same.pdf',
          after: 'same.pdf',
          document: { previous: a, current: c },
        },
      ],
    },
  ])
  const edited = { ...c, fileName: 'changed.pdf', type: 'Receipt' }
  expect(documentChanges([c], [edited])).toEqual([
    {
      kind: 'document',
      before: 'same.pdf',
      after: 'changed.pdf',
      document: { previous: c, current: edited },
    },
  ])
  expect(documentChanges([a, b], [b, a])).toEqual([])
  expect(documentChanges([a, a], [a])).toEqual([
    { kind: 'documentMissing', before: 'same.pdf', document: { previous: a } },
  ])
  const privateJson = JSON.stringify(report([second], true))
  expect(privateJson).toContain('"contentId":"A"')
  expect(privateJson).toContain('"contentId":"C"')
  expect(JSON.stringify(report([second], false))).not.toMatch(/contentId|same.pdf|sample-event/)
})

it('keeps different sources and ambiguous filename matches separate', () => {
  const a = { fileName: 'a', contentId: '1', sourceType: 'Applicant Provided' }
  const b = { ...a, contentId: '2', sourceType: 'USCIS Generated' }
  expect(documentChanges([a], [b]).map((x) => x.kind)).toEqual(['document', 'documentMissing'])
  const c = { ...a, contentId: '3' }
  const d = { ...a, contentId: '4' }
  expect(documentChanges([a, c], [d]).map((x) => x.document)).toEqual([
    { current: d },
    { previous: a },
    { previous: c },
  ])
  expect(documentChanges([d], [a, c]).map((x) => x.document)).toEqual([
    { current: a },
    { current: c },
    { previous: d },
  ])
  expect(documentChanges([{ type: 'Notice' }], [{ type: 'Receipt' }]).map((x) => x.kind)).toEqual([
    'document',
    'documentMissing',
  ])
})
it('does not treat failed, null, or omitted collections as confirmed disappearances', () => {
  const gap: Readings = { ...read({ notices: null }), documents: { ok: false, error: 'network' } }
  const partial = reconcile(baseline(), gap, 20)
  const again = reconcile(partial, read({ notices: undefined }), 25)
  expect(again.journal).toEqual([])
  expect(again.documents.last?.value).toEqual(source.documents)
  expect(noticesOf(again)).toEqual({ value: source.detail.notices, at: 10 })
  expect(actions(again, new Date(2026, 1, 2))).toContainEqual({
    kind: 'appointment',
    date: '2099-01-14',
    stale: true,
  })
  const back = reconcile(again, read(), 30)
  expect(back.savedNotices).toBeUndefined()
  expect(back.journal).toEqual([])
  expect(detail.safeParse({ ...source.detail, notices: [{}] }).success).toBe(false)
  const omitted = reconcile(again, read({ notices: [] }, []), 30)
  expect(omitted.journal[0]?.changes.map((c) => c.kind)).toEqual([
    'documentMissing',
    'noticeMissing',
  ])
  expect(omitted.journal[0]?.changes[1]?.before).toContain('2099-01-14')
  expect(actions(omitted, new Date(2026, 1, 2))).not.toContainEqual(
    expect.objectContaining({ kind: 'appointment' }),
  )
  expect(unread(reconcile(omitted, read({ notices: [] }, []), 40))).toBe(2)
  const timeGone = reconcile(
    back,
    read({ notices: [{ ...source.detail.notices[0], appointmentDateTime: null }] }),
    40,
  )
  expect(timeGone.journal[0]?.changes).toMatchObject([
    {
      kind: 'appointmentMissing',
      before: '2099-01-14',
      fields: [{ key: 'appointmentDateTime', before: '2099-01-14' }],
    },
  ])
})

it('timestamps baseline and backdated events independently, including after gaps and reorderings', () => {
  const original = baseline()
  const first = source.detail.events[0]!
  const second = { eventId: 'other', eventCode: 'FTA0', eventDateTime: '2025-06-01' }
  const added = reconcile(original, read({ events: [second, first] }), 50)
  const oldEvent = timeline(added, 'en').find((x) => x.date === '2025-06-01')
  expect(oldEvent?.firstSeenAt).toBe(50)
  expect(timeline(added, 'en').find((x) => x.recorded)?.firstSeenAt).toBe(10)
  expect(added.journal[0]?.changes).toHaveLength(1)
  const empty = reconcile(added, read({ events: [] }), 60)
  expect(timeline(empty, 'es').filter((x) => x.previous)).toHaveLength(2)
  const back = reconcile(empty, read({ events: [first, second] }), 70)
  expect(back.observedEvents).toEqual([
    { event: first, firstSeenAt: 10 },
    { event: second, firstSeenAt: 50 },
  ])
  expect(back.journal.map((b) => b.changes.map((c) => c.kind))).toEqual([
    ['eventRestored', 'eventRestored'],
    ['eventMissing', 'eventMissing'],
    ['event'],
  ])
  expect(reconcile(back, read({ events: [second, first] }), 75).journal).toEqual(back.journal)
  const changed = { ...first, updatedAtTimestamp: '2026-10-01' }
  expect(observeEvents(back.observedEvents!, [changed], 80)[0]).toEqual({
    event: changed,
    firstSeenAt: 10,
  })
  expect(observeEvents(back.observedEvents!, null, 90)).toEqual(back.observedEvents)
})

it('preserves anonymous event identities across changes in ordering and duplicate counts', () => {
  const a = { eventCode: 'X', eventDateTime: '2024-01-02', createdAt: '2024-02-02' }
  const b = { ...a, createdAt: '2024-02-03' }
  const c = { ...a, eventCode: 'Y' }
  const d = { ...a, eventDateTime: '2024-01-03' }
  const known = observeEvents([], [a, a], 10)
  const partial = observeEvents(known, [b, c, d, a], 20)
  expect(partial.map((e) => e.firstSeenAt)).toEqual([20, 20, 20, 10, 10])
  expect(observeEvents(partial, [a, a, a], 30).map((e) => e.firstSeenAt)).toEqual([
    10, 10, 30, 20, 20, 20,
  ])
  fc.assert(
    fc.property(fc.shuffledSubarray([a, b, c, d], { minLength: 4 }), (events) => {
      const result = observeEvents(partial, events, 99)
      expect(result).toHaveLength(5)
      for (const x of result) expect(x.firstSeenAt).toBe(x.event === a ? 10 : 20)
    }),
  )
})
it('links only one exact notice ID within this case and refuses lookalikes', () => {
  const row = detail.parse({
    ...source.detail,
    evidenceRequests: [{ noticeId: 123 }],
    notices: [{ letterId: ' 123 ' }],
  })
  const notice = row.notices![0]!
  expect(matchingNotice(row.evidenceRequests![0]!, [notice])).toBe(notice)
  expect(matchingNotice({ noticeId: 'a' }, [{ noticeId: 'a' }])).toEqual({ noticeId: 'a' })
  expect(matchingNotice({ noticeId: '123' }, [notice, notice])).toBeUndefined()
  expect(matchingNotice({ noticeId: '123' }, [{ ...notice, noticeId: 'other' }])).toBeUndefined()
  expect(matchingNotice({ requestId: '123' }, [notice])).toBeUndefined()
  expect(matchingNotice({ noticeId: '' }, [{ letterId: '' }])).toBeUndefined()
  expect(matchingNotice({ noticeId: '123' }, [{ letterId: '0123' }])).toBeUndefined()
})

it('validates USPS numbers in both languages, removes duplicates and never trusts source URLs', () => {
  const id = '9400000000000000000000'
  const url = `https://tools.usps.com/go/TrackConfirmAction?tLabels=${id}`
  expect(
    deliveryNumbers([`The tracking number assigned is ${id}.`, `Número de rastreo: ${id}.`]),
  ).toEqual([{ id, url }])
  expect(deliveryNumbers(['The tracking number is 9400 0000 0000 0000 0000 00.'])).toEqual([
    { id, url },
  ])
  expect(deliveryNumbers(['Número de seguimiento es ea000000000us'])[0]?.id).toBe('EA000000000US')
  expect(deliveryNumbers([], id, 'USPS')).toEqual([{ id, url }])
  expect(deliveryNumbers([], id, 'DHL')).toEqual([])
  expect(
    deliveryNumbers(
      [
        `Your receipt is ${id}`,
        `UPS tracking number ${id}`,
        'Tracking number IOE0000000001',
        'Tracking number 92000000000',
        `Tracking number: ${id}X`,
      ],
      'https://example.invalid/',
    ),
  ).toEqual([])
})
it('shows the inquiry reminder on the local date and suppresses it for closed cases', () => {
  const row = { ...baseline(), inquiry: '2026-01-15' }
  const due = (entry: typeof row, date: Date) =>
    actions(entry, date).filter((x) => x.kind === 'inquiry')
  expect(due(row, new Date(2026, 0, 14, 23, 59))).toEqual([])
  expect(due(row, new Date(2026, 0, 15, 0, 0))).toEqual([{ kind: 'inquiry', date: '2026-01-15' }])
  expect(due(reconcile(row, read({ closed: true }), 30), new Date(2026, 0, 16))).toEqual([])
})

it('restricts carrier links to complete supported tracking formats', () => {
  const standard = `9${'0'.repeat(19)}`
  for (const id of [standard, ...[23, 27, 31].map((count) => `420${'1'.repeat(count)}`)]) {
    expect(deliveryNumbers([`Tracking no: ${id}`])).toEqual([
      { id, url: `https://tools.usps.com/go/TrackConfirmAction?tLabels=${id}` },
    ])
  }
  for (const label of [
    'Tracking#',
    'Tracking  no.',
    'Tracking number assigned  is:',
    'Tracking number assigned is  ',
    'Número de rastreo:',
  ]) {
    expect(deliveryNumbers([`${label}${standard}`])[0]?.id).toBe(standard)
  }
  expect(deliveryNumbers([], standard, 'US Postal Service')[0]?.id).toBe(standard)
  for (const invalid of [
    `1${standard}`,
    `${standard}0`,
    `${standard}000`,
    '4200000000000000000',
    'AB000000000CA',
  ]) {
    expect(deliveryNumbers([], invalid, 'USPS')).toEqual([])
  }
  for (const invalid of ['another USPS', 'USPS redirect', 'UPS'])
    expect(deliveryNumbers([], standard, invalid)).toEqual([])
})
