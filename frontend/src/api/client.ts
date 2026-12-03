/** Cliente HTTP tipado: JWT no header, refresh automático em 401 e erros normalizados. */

export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '/api'

const ACCESS_KEY = 'clinora.access'
const REFRESH_KEY = 'clinora.refresh'

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set(access: string, refresh?: string) {
    localStorage.setItem(ACCESS_KEY, access)
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export class ApiError extends Error {
  status: number
  data: unknown
  constructor(status: number, data: unknown) {
    super(errorMessage(data, status))
    this.status = status
    this.data = data
  }
}

/** Converte `{"detail": ...}` ou erros de campo do DRF em uma frase legível. */
export function errorMessage(data: unknown, status = 0): string {
  if (!data) return status ? `Erro ${status}` : 'Falha de conexão com o servidor'
  if (typeof data === 'string') return data.slice(0, 200)
  if (Array.isArray(data)) return data.map((d) => errorMessage(d)).join(' ')
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>
    if (typeof obj.detail === 'string') return obj.detail
    return Object.entries(obj)
      .map(([k, v]) => {
        const msg = errorMessage(v)
        return k === 'non_field_errors' ? msg : `${k}: ${msg}`
      })
      .join(' · ')
  }
  return String(data)
}

let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn
}

let refreshing: Promise<boolean> | null = null
async function tryRefresh(): Promise<boolean> {
  const refresh = tokens.refresh
  if (!refresh) return false
  refreshing ??= fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })
    .then(async (r) => {
      if (!r.ok) return false
      const data = (await r.json()) as { access: string; refresh?: string }
      tokens.set(data.access, data.refresh)
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

type Query = Record<string, string | number | boolean | null | undefined>

export function buildQuery(params?: Query): string {
  if (!params) return ''
  const q = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') q.set(k, String(v))
  }
  const s = q.toString()
  return s ? `?${s}` : ''
}

interface RequestOptions {
  method?: string
  body?: unknown
  params?: Query
  auth?: boolean
}

export async function request<T>(path: string, opts: RequestOptions = {}, retried = false): Promise<T> {
  const { method = 'GET', body, params, auth = true } = opts
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (auth && tokens.access) headers.Authorization = `Bearer ${tokens.access}`

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, null)
  }

  if (res.status === 401 && auth && !retried) {
    if (await tryRefresh()) return request<T>(path, opts, true)
    tokens.clear()
    onUnauthorized()
  }

  const text = await res.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }
  if (!res.ok) throw new ApiError(res.status, data)
  return data as T
}

export const http = {
  get: <T>(path: string, params?: Query) => request<T>(path, { params }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body ?? {} }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body }),
  del: <T = void>(path: string, params?: Query) => request<T>(path, { method: 'DELETE', params }),
  public: {
    get: <T>(path: string, params?: Query) => request<T>(path, { params, auth: false }),
    post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body ?? {}, auth: false }),
  },
}
