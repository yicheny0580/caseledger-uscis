import type { Store } from './storage'
import { type Raw, readCase, SignedOut } from './uscis'

// One FIFO queue for the entire open page, including manual retries. A stopped
// job cannot display a notification or replace the in-memory raw record.
export class Refresh {
  private jobs = new Map<string, AbortController>()
  private tail = Promise.resolve()
  private pauseUntil = 0
  raw = new Map<string, Raw>()
  private hooks: {
    update: () => void
    signOut: () => void
    changed: () => void
    error: () => void
    busy: () => void
  }
  private db: Store

  constructor(db: Store, hooks: Refresh['hooks']) {
    this.db = db
    this.hooks = hooks
  }
  pending(id: string) {
    return this.jobs.has(id)
  }
  get working() {
    return this.jobs.size > 0
  }

  cancel(id: string) {
    this.jobs.get(id)?.abort()
    this.jobs.delete(id)
    this.raw.delete(id)
    this.hooks.update()
  }
  stop() {
    for (const job of this.jobs.values()) job.abort()
    this.jobs.clear()
    this.raw.clear()
    this.hooks.update()
  }

  run(id: string) {
    if (this.jobs.has(id)) return this.tail
    if (Date.now() < this.pauseUntil) {
      this.hooks.busy()
      return this.tail
    }
    const job = new AbortController()
    const { signal } = job
    this.jobs.set(id, job)
    this.hooks.update()
    this.tail = this.tail.then(async () => {
      try {
        if (signal.aborted || Date.now() < this.pauseUntil) return
        const current = await this.db.begin(id)
        if (!current || signal.aborted) return
        const { readings, raw, busy } = await readCase(current.receipt, signal)
        if (busy) {
          this.pauseUntil = Date.now() + 60000
          this.hooks.busy()
        }
        const changed = await this.db.commit(id, current.ticket, readings, signal)
        if (changed === undefined || signal.aborted) return
        this.raw.set(id, raw)
        if (changed) this.hooks.changed()
      } catch (error) {
        if (!signal.aborted) {
          if (error instanceof SignedOut) this.hooks.signOut()
          else this.hooks.error()
        }
      } finally {
        if (this.jobs.get(id) === job) {
          this.jobs.delete(id)
          this.hooks.update()
        }
      }
    })
    return this.tail
  }
}
