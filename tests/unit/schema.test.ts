import * as fc from 'fast-check'
import { expect, it } from 'vitest'
import { endpoints, receiptNumber, status } from '../../src/domain/schema'
import { discover } from '../../src/services/uscis'
import { receipt, sample } from '../data'

// swagger_3.yaml v1.0.0, success examples with short synthetic descriptions.
const official = {
  receiptNumber: 'EAC9999103403',
  formType: 'I-130',
  submittedDate: '09-05-2023 14:28:46',
  modifiedDate: '09-06-2023 14:28:46',
  current_case_status_text_en: 'Case Was Approved',
  current_case_status_desc_en: 'English explanation',
  current_case_status_text_es: 'Caso Fue Aprobado',
  current_case_status_desc_es: 'Explicación en español',
  hist_case_status: [
    {
      date: '2023-09-05',
      completed_text_en: 'Example history',
      completed_text_es: 'Historial de ejemplo',
    },
  ],
}

it('maps both official success variants without fabricating an IOE date or current status date', () => {
  const result = status.parse({ case_status: official })
  expect(result).toMatchObject({
    receiptNumber: official.receiptNumber,
    formType: 'I-130',
    statusTitle: 'Case Was Approved',
    statusText: 'English explanation',
    statusTitleSpanish: 'Caso Fue Aprobado',
    statusTextSpanish: 'Explicación en español',
    submittedDate: official.submittedDate,
    modifiedDate: official.modifiedDate,
    historicalCaseStatuses: [
      {
        date: '2023-09-05',
        statusTitle: 'Example history',
        statusTitleSpanish: 'Historial de ejemplo',
      },
    ],
  })
  expect(result).not.toHaveProperty('currentActionCodeDate')
  const ioe = status.parse({
    case_status: { ...official, receiptNumber: receipt, hist_case_status: null },
  })
  expect(ioe).toMatchObject({
    submittedDate: undefined,
    modifiedDate: undefined,
    historicalCaseStatuses: undefined,
  })
  expect(status.safeParse({ message: 'No case status' }).success).toBe(false)
})
it('reads the account envelope without rendering HTML, unknown fields or names as trusted data', () => {
  const row = sample()
  expect(endpoints.detail.parse({ data: row.detail })).not.toHaveProperty('applicantName')
  expect(endpoints.status.parse({ data: row.status })).toMatchObject({
    jurisdiction: 'NBC',
    statusText: expect.stringContaining('Learn more'),
  })
  expect(endpoints.status.parse({ data: row.status }).statusText).not.toContain('href')
  expect(endpoints.documents.parse({ data: [] })).toEqual([])
  expect(endpoints.documents.safeParse({ data: null }).success).toBe(false)
  expect(endpoints.detail.safeParse({ data: { receiptNumber: receipt } }).success).toBe(false)
  expect(
    endpoints.status.safeParse({
      data: { ...row.status, historicalCaseStatuses: [{ actionCode: {} }] },
    }).success,
  ).toBe(false)
})
it('recognizes both specified receipt formats without scanning arbitrary text', () => {
  expect(receiptNumber(' eac-9999103403 ')).toBe('EAC9999103403')
  expect(receiptNumber('LIN*000000007')).toBe('LIN*000000007')
  expect(receiptNumber('123*000000007')).toBeUndefined()
  expect(receiptNumber('ABC*0000000070')).toBeUndefined()
  expect(receiptNumber('IOE../../users')).toBeUndefined()
  expect(
    discover('Receipt # IOE0000000001\n Example IOE0000000002\nReceipt Number: lin*000000007', [
      receipt,
    ]),
  ).toEqual([receipt, 'LIN*000000007'])
})
it('finds every receipt across languages and page sections without the old 25-case limit', () => {
  const all = Array.from({ length: 32 }, (_, i) => `IOE${String(i).padStart(10, '0')}`)
  const cards = all.map((n) => `Receipt No. #:\n${n}`).join('\n')
  const page = `${cards}
    Número de recibo: eac-10-121-00123
    Example: Receipt # IOE0000000999
    Ejemplo: Recibo # IOE0000000998
    Receipt # IOE000000099812
    Reference IOE0000000997`
  expect(discover(page, ['invalid', 'ioe0000000000'])).toEqual([...all, 'EAC1012100123'])
})
it('does not stringify malformed codes even with a fresh record for every input', () => {
  fc.assert(
    fc.property(fc.jsonValue(), (value) => {
      const fresh = sample()
      const result = status.safeParse({
        data: { ...fresh.status, historicalCaseStatuses: [{ actionCode: value }] },
      })
      if (value != null && typeof value !== 'string') expect(result.success).toBe(false)
      else expect(result.success).toBe(true)
    }),
    { numRuns: 400 },
  )
})
