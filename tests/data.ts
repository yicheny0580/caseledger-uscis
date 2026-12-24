export const receipt = 'IOE0000000001'
export const second = 'IOE0000000002'
export function sample(number = receipt) {
  return {
    detail: {
      receiptNumber: number,
      formType: 'I-485',
      formName: 'Application to Register Permanent Residence or Adjust Status',
      applicantName: 'PRIVATE APPLICANT',
      updatedAtTimestamp: '2026-08-04T09:00:00Z',
      submissionDate: '2026-05-04',
      elisChannelType: 'Lockbox',
      closed: false,
      actionRequired: false,
      isPremiumProcessed: false,
      events: [
        {
          eventId: 'sample-event',
          eventCode: 'FTA0',
          eventTimestamp: '2026-07-09T21:58:24.159Z',
          createdAtTimestamp: '2026-07-10T01:00:00Z',
        },
      ],
      notices: [
        {
          receiptNumber: number,
          letterId: 'test-letter',
          generationDate: '2026-06-19T23:43:31Z',
          appointmentDateTime: '2099-01-14',
          actionType: 'Appointment Scheduled',
        },
      ],
      evidenceRequests: [
        {
          noticeId: 'demo-notice',
          actionType: 'Request for evidence',
          generationDate: '2026-08-02',
          expirationDate: '2099-01-24',
          responseCount: 0,
          isRespondedTo: false,
        },
      ],
    },
    status: {
      receiptNumber: number,
      formType: 'I-485',
      statusTitle: 'Case Is Being Actively Reviewed',
      statusText:
        'We are reviewing your case, Receipt Number ' +
        number +
        '. <a href="https://example.invalid/">Learn more</a>.',
      currentActionCode: 'FTA0',
      currentActionCodeDate: '2026-07-09T21:58:24Z',
      statusTitleSpanish: 'Estamos revisando su caso',
      statusTextSpanish: `Número de recibo ${number}`,
      jurisdictionDescription: 'National Benefits Center',
      jurisdiction: 'NBC',
      isPremiumRefunded: false,
      historicalCaseStatuses: [
        {
          date: '05-04-2026 00:00:00',
          actionCode: 'IAF',
          statusTitle: 'Case received',
          statusTitleSpanish: 'Caso recibido',
        },
      ],
    },
    documents: [
      {
        contentId: 'test-file',
        fileName: `PRIVATE-FILENAME-${number}.pdf`,
        type: 'Account Acceptance Notice',
        createDate: '2026-06-04T02:09:53.542+0000',
        sourceType: 'USCIS Generated',
      },
    ],
  }
}
