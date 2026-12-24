import { expect, it, vi } from 'vitest'
import { origin, readCase, SignedOut, session } from '../../src/services/uscis'
import { receipt, sample, second } from '../data'

const signal = new AbortController().signal
it('only accepts validated receipts from supported case list fields', async () => {
  const get = vi.fn().mockResolvedValue(
    Response.json({
      data: [
        { receipt_number: receipt },
        { caseNumber: second },
        { number: 'EAC*000000012' },
        { number: 123 },
        { receiptNumber: 'invalid', memo: 'IOE0000000008' },
      ],
    }),
  )
  vi.stubGlobal('fetch', get)
  expect(await session(signal)).toEqual([receipt, second, 'EAC*000000012'])
})
it('makes only read-only same-origin requests, even for a receipt containing an asterisk', async () => {
  const n = 'EAC*000000012'
  const data = sample(n)
  const get = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ data: [] }))
    .mockResolvedValueOnce(Response.json({ data: data.detail }))
    .mockResolvedValueOnce(Response.json({ data: data.status }))
    .mockResolvedValueOnce(Response.json({ data: [] }))
  vi.stubGlobal('fetch', get)
  expect(await session(signal)).toEqual([])
  const { readings } = await readCase(n, signal)
  expect(readings.documents).toEqual({ ok: true, value: [] })
  expect(get.mock.calls.map(([url]) => url)).toEqual(
    [
      'cases',
      'cases/EAC*000000012',
      'case_status/EAC*000000012',
      'cases/EAC*000000012/documents',
    ].map((path) => `${origin}/account/case-service/api/${path}`),
  )
  for (const [, opts] of get.mock.calls) {
    expect(opts).toMatchObject({
      method: 'GET',
      credentials: 'same-origin',
      mode: 'same-origin',
      redirect: 'manual',
      cache: 'no-store',
    })
  }
  await expect(readCase('../private', signal)).rejects.toThrow()
  expect(get).toHaveBeenCalledTimes(4)
})
it('does not use a different receipt, a malformed history, or null as a successful refresh', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ data: sample(second).detail }))
      .mockResolvedValueOnce(
        Response.json({
          data: { ...sample().status, historicalCaseStatuses: [{ actionCode: {} }] },
        }),
      )
      .mockResolvedValueOnce(Response.json({ data: null })),
  )
  const { raw, readings } = await readCase(receipt, signal)
  expect(raw).toEqual({})
  expect(readings).toEqual({
    detail: { ok: false, error: 'format' },
    status: { ok: false, error: 'format' },
    documents: { ok: false, error: 'empty' },
  })
})
it('backs off the rest of a rate-limited refresh', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 429 }))
  vi.stubGlobal('fetch', fetch)
  const result = await readCase(receipt, signal)
  expect(result.busy).toBe(true)
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(result.readings.documents).toEqual({ ok: false, error: 'busy' })
})
it('fails closed on HTML sign-in and stops requests', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(new Response('<html/>', { headers: { 'Content-Type': 'text/html' } }))
  vi.stubGlobal('fetch', fetch)
  await expect(readCase(receipt, signal)).rejects.toBeInstanceOf(SignedOut)
  expect(fetch).toHaveBeenCalledTimes(1)
})
