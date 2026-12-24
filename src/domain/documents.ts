import type { Change } from './model'
import type { CaseDocument, Documents } from './schema'

function fingerprint(d: CaseDocument) {
  return JSON.stringify([d.contentId, d.fileName, d.type, d.sourceType, d.createDate])
}

// Cancel exact matches first, including duplicate copies. Then match revisions
// by stable ID. Only pair a replacement by name within a single source when
// there is exactly one unmatched candidate on each side.
export function documentChanges(before: Documents, after: Documents): Change[] {
  const prior = new Set(before.keys())
  const next = new Set(after.keys())
  const changes: Change[] = []
  function record(previous: CaseDocument | undefined, current: CaseDocument | undefined) {
    changes.push({
      kind: current ? 'document' : 'documentMissing',
      before: previous?.fileName || previous?.type || undefined,
      after: current?.fileName || current?.type || undefined,
      document: { previous, current },
    })
  }
  function pair(key: (row: CaseDocument) => string | undefined, exact = false) {
    function grouped(rows: Documents, indexes: Set<number>) {
      const groups = new Map<string, number[]>()
      for (const index of indexes) {
        const row = rows[index]
        const id = row && key(row)
        if (!id) continue
        const group = groups.get(id) ?? []
        group.push(index)
        groups.set(id, group)
      }
      return groups
    }
    const old = grouped(before, prior)
    for (const [id, indices] of grouped(after, next)) {
      const matches = old.get(id)
      if (!matches || (!exact && (indices.length !== 1 || matches.length !== 1))) continue
      for (const index of indices) {
        const previous = matches.pop()
        if (previous === undefined) break
        prior.delete(previous)
        next.delete(index)
        if (!exact) record(before[previous], after[index])
      }
    }
  }
  pair(fingerprint, true)
  pair((row) => row.contentId || undefined)
  pair((row) => (row.fileName ? JSON.stringify([row.fileName, row.sourceType]) : undefined))
  for (const i of next) record(undefined, after[i])
  for (const i of prior) record(before[i], undefined)
  return changes
}
