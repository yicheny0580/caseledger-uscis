import { parseDate } from './dates'
import { type Entry, filed, form, unread } from './model'
import { eventObservations, initialOffice } from './observations'
import { sources } from './schema'

export function safeForm(row: Entry) {
  const code = form(row) ?? ''
  return /^[A-Z]{1,2}-\d{2,4}[A-Z]{0,2}$/.test(code) ? code : undefined
}

// A masked report is built from a closed list. In particular, free text,
// history values, user labels, opaque IDs and filenames never enter it.
export function report(rows: Entry[], full: boolean) {
  return rows.map((row, i) => {
    const detail = row.detail.last?.value
    const summary = {
      case: i + 1,
      form: safeForm(row),
      filed: parseDate(filed(row))?.day,
      actionRequired: detail?.actionRequired,
      closed: detail?.closed,
      notices: detail?.notices?.length,
      evidenceRequests: detail?.evidenceRequests?.length,
      documents: row.documents.last?.value.length,
      unread: unread(row),
      sources: sources.map((key) => ({
        name: key,
        lastSuccess: row[key].last?.at ? new Date(row[key].last.at).toISOString() : null,
        available: !!row[key].last && !row[key].error,
      })),
    }
    return full
      ? {
          ...summary,
          record: {
            receipt: row.receipt,
            nickname: row.nickname,
            group: row.group,
            inquiry: row.inquiry,
            archived: row.archived,
            details: row.detail.last?.value,
            status: row.status.last?.value,
            documents: row.documents.last?.value,
            history: row.journal,
            initialOffice: initialOffice(row),
            earlierStatuses: row.earlierStatuses,
            omittedStatus: row.omittedStatus,
            omittedDetail: row.omittedDetail,
            events: eventObservations(row),
            savedNotices: row.savedNotices,
          },
        }
      : summary
  })
}
