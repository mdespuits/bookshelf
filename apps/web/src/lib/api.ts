import type { ApiErrorBody } from '@bookshelf/shared'

export class ApiError extends Error {
  readonly status: number
  readonly body: ApiErrorBody & Record<string, unknown>

  constructor(status: number, body: ApiErrorBody & Record<string, unknown>) {
    super(body.message || `Request failed (${status})`)
    this.status = status
    this.body = body
  }

  /** First validation message for a given field path, e.g. "dateFinished". */
  fieldError(path: string): string | undefined {
    return this.body.issues?.find((i) => i.path === path)?.message
  }
}

type Query = Record<string, string | number | undefined | null>

function withQuery(path: string, query?: Query): string {
  if (!query) return path
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  }
  const qs = params.toString()
  return qs ? `${path}?${qs}` : path
}

async function request<T>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const res = await fetch(`/api${withQuery(path, query)}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    // Nest puts our message in `message`; it can be an array for some built-in errors.
    const message = Array.isArray(data.message) ? data.message[0] : data.message
    throw new ApiError(res.status, { statusCode: res.status, ...data, message: message ?? res.statusText })
  }
  return data as T
}

export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, undefined, query),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: <T = void>(path: string) => request<T>('DELETE', path),
}
