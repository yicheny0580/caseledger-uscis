import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { blank, defaults, type Readings, unread } from '../../src/domain/model'
import { Store } from '../../src/services/storage'
import { receipt, sample, second } from '../data'

const data = sample()
const readings: Readings = {
  detail: { ok: true, value: data.detail },
  status: { ok: true, value: data.status },
  documents: { ok: true, value: data.documents },
}
const info = { receipt, nickname: 'test', group: '', inquiry: '' }
let store: Store
beforeEach(() => {
  store = new Store(crypto.randomUUID())
})
afterEach(async () => {
  await store.delete()
})
const signal = new AbortController().signal

it('upgrades saved preferences and leaves existing cases and their metadata intact', async () => {
  const old = new Dexie(store.name)
  old.version(1).stores({ cases: 'id,&receipt,addedAt', settings: '' })
  const row = blank(info)
  await old.table('cases').put(row)
  await old
    .table('settings')
    .put({ lang: 'es', hide: true, interval: 30, notify: false, theme: 'auto' }, 'prefs')
  old.close()
  expect((await store.snapshot()).prefs).toMatchObject({
    lang: 'es',
    hide: true,
    interval: 30,
    autoAdd: true,
  })
  expect(await store.addDiscovered([receipt, second], signal)).toHaveLength(1)
  expect(await store.cases.get(row.id)).toEqual(row)
})

it('two tabs discover each case once without overwriting the archive or a saved note', async () => {
  const tab = new Store(store.name)
  try {
    const batches = await Promise.all([
      store.addDiscovered([receipt, second, second], signal),
      tab.addDiscovered([second, receipt], signal),
    ])
    expect(batches.flat()).toHaveLength(2)
    const row = (await store.cases.where({ receipt }).first())!
    await store.edit(info, row.id)
    await store.archive(row.id, true)
    expect(await tab.addDiscovered([receipt, second], signal)).toEqual([])
    expect(await tab.cases.get(row.id)).toMatchObject({ archived: true, nickname: 'test' })
    expect(await tab.cases.count()).toBe(2)
  } finally {
    tab.close()
  }
})

it('dismisses corrected and removed numbers, supports manual re-add, and keeps erasure empty', async () => {
  const { id } = await store.edit(info)
  const replacement = await store.edit({ ...info, receipt: second }, id)
  await store.remove(replacement.id)
  expect(await store.addDiscovered([receipt, second], signal)).toEqual([])
  expect(await store.cases.count()).toBe(0)
  expect(await store.dismissed.count()).toBe(2)
  await store.edit(info)
  expect(await store.dismissed.count()).toBe(1)
  await store.erase()
  expect(await store.dismissed.count()).toBe(0)
  expect(await store.addDiscovered([receipt, second], signal)).toEqual([])
  expect(await store.cases.count()).toBe(0)
  await store.settings.put(defaults, 'prefs')
  expect(await store.addDiscovered([receipt], AbortSignal.abort())).toEqual([])
  expect(await store.addDiscovered([receipt, second], signal)).toHaveLength(2)
})

it('rejects stale commits after delete, correction, cancellation, a superseding tab or erasure', async () => {
  const { id } = await store.edit(info)
  const ticket = async () => (await store.begin(id))!.ticket
  const stale = await ticket()
  const current = await ticket()
  expect(await store.commit(id, stale, readings, signal)).toBeUndefined()
  expect(await store.commit(id, current, readings, AbortSignal.abort())).toBeUndefined()
  expect((await store.cases.get(id))?.status.last).toBeUndefined()
  const old = await ticket()
  await store.remove(id)
  const newer = await store.edit(info)
  expect(newer.id).not.toBe(id)
  expect(await store.commit(id, old, readings, signal)).toBeUndefined()
  const other = (await store.begin(newer.id))!
  const final = await store.edit({ ...info, receipt: second }, newer.id)
  expect(await store.commit(newer.id, other.ticket, readings, signal)).toBeUndefined()
  expect((await store.snapshot()).rows).toEqual([final])
  await store.erase()
  expect((await store.snapshot()).rows).toEqual([])
})
it('rolls back a failed case write without advancing the journal or losing a nickname edit', async () => {
  const { id } = await store.edit(info)
  const first = (await store.begin(id))!
  await store.commit(id, first.ticket, readings, signal)
  const second = (await store.begin(id))!
  await store.edit({ ...info, nickname: 'Updated' }, id)
  const changed: Readings = {
    ...readings,
    detail: { ok: true, value: { ...data.detail, closed: true } },
  }
  vi.spyOn(store.cases, 'put').mockRejectedValueOnce(new DOMException('Full', 'QuotaExceededError'))
  await expect(store.commit(id, second.ticket, changed, signal)).rejects.toThrow('Full')
  const old = (await store.cases.get(id))!
  expect(old.detail.last?.value.closed).toBe(false)
  expect(old.nickname).toBe('Updated')
  expect(unread(old)).toBe(0)
  expect(await store.commit(id, second.ticket, changed, signal)).toBe(true)
  const row = (await store.cases.get(id))!
  expect(row.detail.last?.value.closed).toBe(true)
  expect(unread(row)).toBe(1)
  await store.seen(id, 1)
  await store.seen(id, 0)
  expect(unread((await store.cases.get(id))!)).toBe(0)
})

it('marks multiple unread cases seen atomically without lowering higher seen counters', async () => {
  const firstCase = await store.edit(info)
  const secondCase = await store.edit({ ...info, receipt: second })
  const data2 = sample(second)
  const readings2: Readings = {
    detail: { ok: true, value: data2.detail },
    status: { ok: true, value: data2.status },
    documents: { ok: true, value: data2.documents },
  }
  const t1 = (await store.begin(firstCase.id))!
  const t2 = (await store.begin(secondCase.id))!
  await store.commit(firstCase.id, t1.ticket, readings, signal)
  await store.commit(secondCase.id, t2.ticket, readings2, signal)
  const t1b = (await store.begin(firstCase.id))!
  const t2b = (await store.begin(secondCase.id))!
  await store.commit(
    firstCase.id,
    t1b.ticket,
    { ...readings, detail: { ok: true, value: { ...data.detail, closed: true } } },
    signal,
  )
  await store.commit(
    secondCase.id,
    t2b.ticket,
    { ...readings2, detail: { ok: true, value: { ...data2.detail, closed: true } } },
    signal,
  )
  expect(unread((await store.cases.get(firstCase.id))!)).toBe(1)
  expect(unread((await store.cases.get(secondCase.id))!)).toBe(1)
  await store.seenAll([])
  expect(unread((await store.cases.get(firstCase.id))!)).toBe(1)
  await store.seenAll([
    { id: firstCase.id, number: 1 },
    { id: secondCase.id, number: 1 },
  ])
  expect(unread((await store.cases.get(firstCase.id))!)).toBe(0)
  expect(unread((await store.cases.get(secondCase.id))!)).toBe(0)
  await store.seenAll([{ id: firstCase.id, number: 0 }])
  expect((await store.cases.get(firstCase.id))?.seen).toBe(1)
})
