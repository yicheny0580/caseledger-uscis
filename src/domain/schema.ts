import * as z from 'zod'

// The same parser runs on pages with a strict script-src policy.
z.config({ jitless: true })

const text = z.string().trim().nullish()
const flag = z.boolean().nullish()
const id = z.union([z.string().trim(), z.number().int()]).transform(String).nullish()
export const receiptSchema = z.string().regex(/^[A-Z]{3}(?:\d{10}|\*\d{9})$/)

export function receiptNumber(value: string) {
  return receiptSchema.safeParse(value.toUpperCase().replace(/[\s-]/g, '')).data
}

export const list = z.object({
  data: z.array(
    z.object({
      receiptNumber: text,
      receipt_number: text,
      caseNumber: text.catch(undefined),
      number: text.catch(undefined),
    }),
  ),
})

// Never parse account markup into a live DOM, including an image or link.
export function plainText(value: string) {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|#39);/gi, (entity) => {
      const entities: Record<string, string> = {
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&apos;': "'",
        '&#39;': "'",
        '&nbsp;': ' ',
      }
      return entities[entity.toLowerCase()] ?? entity
    })
    .replace(/\s+/g, ' ')
    .trim()
}
const wording = z.string().transform(plainText).nullish()

const notice = z
  .object({
    receiptNumber: text,
    letterId: id,
    noticeId: id,
    noticeText: wording,
    noticeTextSpanish: wording,
    trackingNumber: text,
    carrier: text,
    generationDate: text,
    appointmentDateTime: text,
    actionType: text,
  })
  .refine((n) =>
    Boolean(
      n.letterId ||
        n.noticeId ||
        n.generationDate ||
        n.appointmentDateTime ||
        n.actionType ||
        n.noticeText ||
        n.noticeTextSpanish ||
        n.trackingNumber,
    ),
  )
const event = z.object({
  eventId: id,
  eventCode: id,
  eventDescription: wording,
  jurisdiction: text,
  jurisdictionDescription: text,
  eventDateTime: text,
  eventTimestamp: text,
  createdAt: text,
  createdAtTimestamp: text,
  updatedAt: text,
  updatedAtTimestamp: text,
})
// These fields are provisional. Absence never implies an answer or deadline.
export const evidence = z.object({
  noticeId: id,
  requestId: id,
  actionType: text,
  generationDate: text,
  expirationDate: text,
  responseCount: z.number().int().nonnegative().nullish(),
  latestResponseDate: text,
  isRespondedTo: flag,
  isExpired: flag,
  finalized: flag,
})
export const detail = z
  .object({
    receiptNumber: receiptSchema,
    formType: text,
    formName: text,
    submissionTimestamp: text,
    submissionDate: text,
    updatedAt: text,
    updatedAtTimestamp: text,
    closed: flag,
    actionRequired: flag,
    elisChannelType: text,
    isPremiumProcessed: flag,
    ackedByAdjudicatorAndCms: flag,
    cmsFailure: flag,
    nonElisPaperFiled: flag,
    noticeMailingPrefIndicator: flag,
    docMailingPrefIndicator: flag,
    areAllGroupStatusesComplete: flag,
    areAllGroupMembersAuthorizedForTravel: flag,
    notices: z.array(notice).nullish(),
    events: z.array(event).nullish(),
    evidenceRequests: z.array(evidence).nullish(),
  })
  .refine((x) =>
    Boolean(
      x.formType ||
        x.formName ||
        x.submissionDate ||
        x.updatedAtTimestamp ||
        x.closed != null ||
        x.actionRequired != null ||
        x.notices ||
        x.events ||
        x.evidenceRequests,
    ),
  )

const history = z.object({
  date: text,
  actionCode: text,
  statusTitle: wording,
  statusTitleSpanish: wording,
  statusText: wording,
  statusTextSpanish: wording,
  description: wording,
  text: wording,
  jurisdiction: text,
  jurisdictionDescription: text,
})
const accountStatus = z.object({
  receiptNumber: receiptSchema,
  formType: text,
  currentActionCode: text,
  currentActionCodeDate: text,
  statusTitle: wording,
  statusTitleSpanish: wording,
  statusText: wording,
  statusTextSpanish: wording,
  jurisdiction: text,
  jurisdictionDescription: text,
  isPremiumProcessed: flag,
  isPremiumRefunded: flag,
  historicalCaseStatuses: z.array(history).nullish(),
})

// USCIS Case Status API v1.0.0 (swagger_3.yaml). Distinct from myUSCIS.
// No client credentials, token exchange or request to the developer API.
const official = z
  .object({
    case_status: z.object({
      receiptNumber: receiptSchema,
      formType: text,
      submittedDate: text,
      modifiedDate: text,
      current_case_status_text_en: wording,
      current_case_status_desc_en: wording,
      current_case_status_text_es: wording,
      current_case_status_desc_es: wording,
      hist_case_status: z
        .array(
          z.object({
            date: text,
            completed_text_en: wording,
            completed_text_es: wording,
          }),
        )
        .nullish(),
    }),
  })
  .transform(({ case_status: x }) => ({
    receiptNumber: x.receiptNumber,
    formType: x.formType,
    submittedDate: x.receiptNumber.startsWith('IOE') ? undefined : x.submittedDate,
    modifiedDate: x.receiptNumber.startsWith('IOE') ? undefined : x.modifiedDate,
    statusTitle: x.current_case_status_text_en,
    statusText: x.current_case_status_desc_en,
    statusTitleSpanish: x.current_case_status_text_es,
    statusTextSpanish: x.current_case_status_desc_es,
    historicalCaseStatuses: x.hist_case_status?.map((row) => ({
      date: row.date,
      statusTitle: row.completed_text_en,
      statusTitleSpanish: row.completed_text_es,
    })),
  }))

export type Status = z.infer<typeof accountStatus> & {
  submittedDate?: string | null
  modifiedDate?: string | null
}

export const status = z
  .union([z.object({ data: accountStatus }).transform((x) => x.data), official])
  .refine((x: Status) =>
    Boolean(
      x.statusTitle ||
        x.statusText ||
        x.statusTitleSpanish ||
        x.statusTextSpanish ||
        x.currentActionCode ||
        x.currentActionCodeDate ||
        x.jurisdiction ||
        x.jurisdictionDescription ||
        x.historicalCaseStatuses?.length,
    ),
  )

export const documents = z.array(
  z
    .object({
      contentId: id,
      fileName: text,
      type: text,
      createDate: text,
      sourceType: text,
    })
    .refine((x) => Boolean(x.contentId || x.fileName || x.type)),
)

export type Detail = z.infer<typeof detail>
export type StatusRecord = z.infer<typeof history>
export type CaseDocument = Documents[number]
export type CaseEvent = z.infer<typeof event>
export type Notice = z.infer<typeof notice>
export type Evidence = z.infer<typeof evidence>
export type Documents = z.infer<typeof documents>

export const endpoints = {
  detail: z.object({ data: detail }).transform((x) => x.data),
  status,
  documents: z.object({ data: documents }).transform((x) => x.data),
}

export type Sections = { detail: Detail; status: Status; documents: Documents }
export type Source = keyof Sections
export const sources = ['detail', 'status', 'documents'] as const
