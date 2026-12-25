import type { Detail, Documents, Status } from '../src/domain/schema'

export type MockCase = {
  receipt: string
  detail: Detail
  status: Status
  documents: Documents
  statusCode?: number
}

const offices = [
  { code: 'NBC', name: 'NATIONAL BENEFITS CENTER' },
  { code: 'NSC', name: 'NEBRASKA SERVICE CENTER' },
  { code: 'SSC', name: 'TEXAS SERVICE CENTER' },
  { code: 'CSC', name: 'CALIFORNIA SERVICE CENTER' },
] as const

export function createMockCases(): Map<string, MockCase> {
  const cases: MockCase[] = [
    {
      receipt: 'IOE0000000001',
      detail: {
        receiptNumber: 'IOE0000000001',
        formType: 'I-485',
        formName: 'Application to Register Permanent Residence or Adjust Status',
        submissionDate: '2026-05-04',
        submissionTimestamp: '2026-05-04T00:00:00.000Z',
        updatedAt: '2026-08-09',
        updatedAtTimestamp: '2026-08-09T18:12:58.000Z',
        closed: false,
        actionRequired: false,
        elisChannelType: 'Lockbox',
        isPremiumProcessed: false,
        ackedByAdjudicatorAndCms: true,
        cmsFailure: false,
        nonElisPaperFiled: false,
        noticeMailingPrefIndicator: true,
        docMailingPrefIndicator: false,
        areAllGroupStatusesComplete: false,
        areAllGroupMembersAuthorizedForTravel: true,
        notices: [
          {
            receiptNumber: 'IOE0000000001',
            letterId: '440000001',
            generationDate: '2026-06-19T23:43:31.000Z',
            appointmentDateTime: '2026-09-20T14:00:00.000Z',
            actionType: 'Appointment Scheduled',
          },
        ],
        evidenceRequests: [
          {
            noticeId: '440000002',
            actionType: 'Request for evidence',
            generationDate: '2026-08-02',
            expirationDate: '2026-10-09',
            responseCount: 0,
            isRespondedTo: false,
          },
        ],
        events: [
          {
            eventId: 'dev-event-iaf-1',
            eventCode: 'IAF',
            eventDateTime: '2026-05-04',
            eventTimestamp: '2026-05-04T14:22:00.000Z',
            createdAtTimestamp: '2026-05-04T14:22:00.000Z',
            updatedAtTimestamp: '2026-05-04T14:22:00.000Z',
          },
          {
            eventId: 'dev-event-fta0-1',
            eventCode: 'FTA0',
            eventDateTime: '2026-07-09',
            eventTimestamp: '2026-07-09T21:58:24.159Z',
            createdAtTimestamp: '2026-07-09T21:59:03.805Z',
            updatedAtTimestamp: '2026-07-09T21:59:03.805Z',
            jurisdiction: 'NBC',
          },
        ],
      },
      status: {
        receiptNumber: 'IOE0000000001',
        formType: 'I-485',
        currentActionCode: 'FTA0',
        currentActionCodeDate: '2026-07-09T21:58:24.000Z',
        statusTitle: 'Case Is Being Actively Reviewed',
        statusText:
          'As of July 9, 2026, we are actively reviewing your Form I-485, Receipt Number IOE0000000001. Our records show nothing is outstanding at this time.',
        statusTitleSpanish: 'El caso está en revisión activa',
        statusTextSpanish:
          'Al 9 de julio de 2026, estamos revisando activamente su Formulario I-485, número de recibo IOE0000000001.',
        jurisdiction: 'NBC',
        jurisdictionDescription: 'NATIONAL BENEFITS CENTER',
        isPremiumProcessed: false,
        isPremiumRefunded: false,
        historicalCaseStatuses: [
          {
            date: '05-04-2026 00:00:00',
            actionCode: 'IAF',
            statusTitle: 'Case Was Received and A Receipt Notice Was Sent',
            statusTitleSpanish: 'El caso fue recibido y se envió un aviso de recibo',
          },
        ],
      },
      documents: [
        {
          contentId: 'dev-doc-1',
          fileName: 'IOE0000000001-20260505-part1.tif',
          type: 'Other',
          createDate: '2026-05-05T16:39:00.000+0000',
          sourceType: 'Applicant Provided',
        },
        {
          contentId: 'dev-doc-2',
          fileName: 'Account Acceptance Notice.pdf',
          type: 'Account Acceptance Notice',
          createDate: '2026-05-05T16:40:00.000+0000',
          sourceType: 'USCIS Generated',
        },
      ],
    },
    {
      receipt: 'IOE0000000002',
      detail: {
        receiptNumber: 'IOE0000000002',
        formType: 'I-765',
        formName: 'Application for Employment Authorization',
        submissionDate: '2026-05-04',
        submissionTimestamp: '2026-05-04T00:00:00.000Z',
        updatedAt: '2026-08-10',
        updatedAtTimestamp: '2026-08-10T02:29:00.000Z',
        closed: false,
        actionRequired: false,
        elisChannelType: 'Lockbox',
        isPremiumProcessed: false,
        ackedByAdjudicatorAndCms: true,
        notices: [],
        evidenceRequests: [],
        events: [
          {
            eventId: 'dev-765-iaf',
            eventCode: 'IAF',
            eventDateTime: '2026-05-04',
            eventTimestamp: '2026-05-04T05:00:00.000Z',
            updatedAtTimestamp: '2026-05-10T20:28:00.000Z',
          },
          {
            eventId: 'dev-765-fta0-1',
            eventCode: 'FTA0',
            eventDateTime: '2026-06-07',
            eventTimestamp: '2026-06-07T20:33:00.000Z',
            updatedAtTimestamp: '2026-06-07T20:33:00.000Z',
          },
          {
            eventId: 'dev-765-fta0-2',
            eventCode: 'FTA0',
            eventDateTime: '2026-06-07',
            eventTimestamp: '2026-06-07T21:07:00.000Z',
            updatedAtTimestamp: '2026-08-09T00:40:00.000Z',
          },
        ],
      },
      status: {
        receiptNumber: 'IOE0000000002',
        formType: 'I-765',
        currentActionCode: 'FTA0',
        currentActionCodeDate: '2026-06-07T16:07:00.000Z',
        statusTitle: 'USCIS Is currently Processing the Case',
        statusText:
          'We are processing your Form I-765, Application for Employment Authorization, Receipt Number IOE0000000002.',
        jurisdiction: 'SSC',
        jurisdictionDescription: 'TEXAS SERVICE CENTER',
        isPremiumProcessed: false,
        isPremiumRefunded: false,
        historicalCaseStatuses: [
          {
            date: '05-04-2026 00:00:00',
            actionCode: 'IAF',
            statusTitle:
              'We received your Form I-765, Application for Employment Authorization, and sent you a receipt notice.',
          },
        ],
      },
      documents: [
        {
          contentId: 'dev-765-doc-1',
          fileName: 'Receipt Notice.pdf',
          type: 'Account Acceptance Notice',
          createDate: '2026-05-05T12:00:00.000+0000',
          sourceType: 'USCIS Generated',
        },
      ],
    },
    {
      receipt: 'IOE0000000003',
      detail: {
        receiptNumber: 'IOE0000000003',
        formType: 'I-131',
        formName: 'Application for Travel Documents',
        submissionDate: '2026-05-04',
        submissionTimestamp: '2026-05-04T00:00:00.000Z',
        updatedAt: '2026-06-18',
        updatedAtTimestamp: '2026-06-18T11:15:00.000Z',
        closed: false,
        actionRequired: false,
        elisChannelType: 'Online',
        isPremiumProcessed: false,
        notices: [],
        evidenceRequests: [],
        events: [
          {
            eventId: 'dev-131-iaf',
            eventCode: 'IAF',
            eventDateTime: '2026-05-04',
            eventTimestamp: '2026-05-04T15:00:00.000Z',
          },
        ],
      },
      status: {
        receiptNumber: 'IOE0000000003',
        formType: 'I-131',
        currentActionCode: 'IAF',
        currentActionCodeDate: '2026-05-04',
        statusTitle: 'Case Was Received',
        statusText: 'On May 4, 2026, we received your Form I-131, Receipt Number IOE0000000003.',
        jurisdiction: 'NSC',
        jurisdictionDescription: 'NEBRASKA SERVICE CENTER',
        isPremiumProcessed: false,
        isPremiumRefunded: false,
        historicalCaseStatuses: [],
      },
      documents: [],
    },
  ]
  return new Map(cases.map((c) => [c.receipt, c]))
}

export function rotateOffice(item: MockCase) {
  const index = offices.findIndex((o) => o.code === item.status.jurisdiction)
  const next = offices[(index + 1) % offices.length] ?? offices[0]
  item.status.jurisdiction = next.code
  item.status.jurisdictionDescription = next.name
  return `${next.name} (${next.code})`
}

export function triggerSilentUpdate(item: MockCase, step: number) {
  const base = Date.parse(item.detail.updatedAtTimestamp ?? '2026-08-10T00:00:00Z')
  const nextIso = new Date(base + 86400000 + step * 60000).toISOString()
  item.detail.updatedAtTimestamp = nextIso
  item.detail.updatedAt = nextIso.slice(0, 10)
  const events = item.detail.events ?? []
  events.push({
    eventId: `dev-silent-${step}`,
    eventCode: 'FTA0',
    eventDateTime: '2026-07-09',
    eventTimestamp: '2026-07-09T21:58:24.159Z',
    createdAtTimestamp: nextIso,
    updatedAtTimestamp: nextIso,
  })
  item.detail.events = events
  return nextIso
}

export function reviseFirstDocument(item: MockCase, step: number) {
  const doc = item.documents[0]
  if (!doc) return 'no documents'
  doc.contentId = `dev-doc-rev-${step}`
  doc.type = `Updated Notice (rev ${step})`
  doc.createDate = new Date().toISOString()
  return doc.type
}
