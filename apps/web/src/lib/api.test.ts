import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './api'

const respond = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  )

afterEach(() => vi.restoreAllMocks())

describe('api client', () => {
  it('prefixes /api, sends cookies and drops empty query params', async () => {
    const spy = respond(200, [])
    await api.get('/books', { q: 'holes', status: '', x: undefined })
    expect(spy).toHaveBeenCalledWith('/api/books?q=holes', expect.objectContaining({ credentials: 'include' }))
  })

  it('sends JSON bodies', async () => {
    const spy = respond(201, { id: 1 })
    await api.post('/books', { title: 'Holes' })
    const init = spy.mock.calls[0][1]!
    expect(init.method).toBe('POST')
    expect(init.body).toBe('{"title":"Holes"}')
  })

  it('returns undefined for 204', async () => {
    respond(204)
    await expect(api.delete('/entries/1')).resolves.toBeUndefined()
  })

  it('throws ApiError with server message and field issues', async () => {
    respond(400, { message: 'Finish date must be on or after the start date', issues: [{ path: 'dateFinished', message: 'Too early' }] })
    const err = (await api.patch('/entries/1', {}).catch((e: unknown) => e)) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(400)
    expect(err.message).toMatch(/Finish date/)
    expect(err.fieldError('dateFinished')).toBe('Too early')
  })

  it('keeps extra fields like existingBookId on conflicts', async () => {
    respond(409, { message: '"Holes" is already in the library', existingBookId: 7 })
    const err = (await api.post('/books', {}).catch((e: unknown) => e)) as ApiError
    expect(err.body.existingBookId).toBe(7)
  })
})
