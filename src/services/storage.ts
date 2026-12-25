import { Dexie, type Table } from 'dexie'
import { reconcile } from '../domain/changes'
import {
  blank,
  type CaseInfo,
  defaults,
  type Entry,
  type Preferences,
  type Readings,
} from '../domain/model'
import { receiptSchema } from '../domain/schema'

type RecordRow = Entry & { ticket?: string }

// Keep a local match key for removals without retaining the receipt text.
function matchKey(receipt: string) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(receipt))
}

export class Store extends Dexie {
  cases!: Table<RecordRow, string>
  settings!: Table<Preferences, string>
  dismissed!: Table<true, ArrayBuffer>
  constructor(name = 'CaseLedger') {
    super(name)
    this.version(1).stores({ cases: 'id,&receipt,addedAt', settings: '' })
    this.version(2).stores({ dismissed: '' })
  }

  async snapshot() {
    const [rows, prefs] = await Promise.all([
      this.cases.orderBy('addedAt').toArray(),
      this.settings.get('prefs'),
    ])
    return { rows, prefs: { ...defaults, ...prefs } }
  }

  async addDiscovered(receipts: string[], signal: AbortSignal) {
    const numbers = [...new Set(receipts.map((n) => receiptSchema.parse(n)))]
    if (!numbers.length || signal.aborted) return []
    const keys = await Promise.all(numbers.map(matchKey))
    if (signal.aborted) return []
    // Recheck preferences, existing cases (including archived ones) and removals
    // together so concurrent scans in two tabs only start one initial check.
    return this.transaction('rw', this.cases, this.settings, this.dismissed, async () => {
      if ((await this.settings.get('prefs'))?.autoAdd === false) return []
      const saved = new Set(await this.cases.where('receipt').anyOf(numbers).uniqueKeys())
      const skipped = await this.dismissed.bulkGet(keys)
      const added = numbers
        .filter((n, i) => !saved.has(n) && !skipped[i])
        .map((receipt) => blank({ receipt, nickname: '', group: '', inquiry: '' }))
      if (signal.aborted || !added.length) return []
      await this.cases.bulkAdd(added)
      return added.map((row) => row.id)
    })
  }

  private async forget(row: RecordRow) {
    const key = await Dexie.waitFor(matchKey(row.receipt))
    await this.cases.delete(row.id)
    await this.dismissed.put(true, key)
  }

  remove(id: string) {
    return this.transaction('rw', this.cases, this.dismissed, async () => {
      const row = await this.cases.get(id)
      if (row) await this.forget(row)
    })
  }

  async edit(info: CaseInfo, id?: string) {
    receiptSchema.parse(info.receipt)
    const key = await matchKey(info.receipt)
    return this.transaction('rw', this.cases, this.dismissed, async () => {
      const old = id ? await this.cases.get(id) : undefined
      if (id && !old) throw new Error('Removed')
      // Correcting a receipt must not move a different case's history to it.
      if (old && old.receipt !== info.receipt) await this.forget(old)
      const row = old && old.receipt === info.receipt ? { ...old, ...info } : blank(info)
      await this.cases.put(row)
      await this.dismissed.delete(key)
      return row
    })
  }

  seen(id: string, number: number) {
    return this.cases
      .where('id')
      .equals(id)
      .modify((row) => {
        row.seen = Math.max(row.seen, number)
      })
  }
  seenAll(entries: { id: string; number: number }[]) {
    if (!entries.length) return Promise.resolve()
    return this.transaction('rw', this.cases, async () => {
      for (const { id, number } of entries) {
        await this.cases
          .where('id')
          .equals(id)
          .modify((row) => {
            row.seen = Math.max(row.seen, number)
          })
      }
    })
  }
  archive(id: string, archived: boolean) {
    return this.cases.update(id, { archived, ticket: undefined })
  }
  async begin(id: string) {
    const ticket = crypto.randomUUID()
    return this.transaction('rw', this.cases, async () => {
      const row = await this.cases.get(id)
      if (!row || row.archived) return
      await this.cases.update(id, { ticket })
      return { receipt: row.receipt, ticket }
    })
  }

  // Read the latest metadata inside the same transaction as the write. Another
  // tab may have deleted, archived, re-added, or refreshed the receipt meanwhile.
  commit(id: string, ticket: string, readings: Readings, signal: AbortSignal) {
    return this.transaction('rw', this.cases, async (transaction) => {
      const old = await this.cases.get(id)
      if (signal.aborted || !old || old.ticket !== ticket || old.archived) return
      const next = reconcile(old, readings, Date.now())
      await this.cases.put({ ...next, ticket: undefined })
      if (signal.aborted) transaction.abort()
      return next.journal.length > old.journal.length
    })
  }

  erase() {
    return this.transaction('rw', this.cases, this.settings, this.dismissed, async () => {
      await this.cases.clear()
      await this.dismissed.clear()
      await this.settings.clear()
      // An open account tab must not immediately repopulate an erased database.
      await this.settings.put({ ...defaults, autoAdd: false }, 'prefs')
    })
  }
}
