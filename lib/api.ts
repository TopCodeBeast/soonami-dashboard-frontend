import axios, { InternalAxiosRequestConfig } from 'axios'
import Cookies from 'js-cookie'

const API_URL = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_PYTHON_API_URL || 'http://localhost:8005'
const FRONTEND = 'soonami-dashboard-frontend'
let sessionGeneration = 0
const sessionInvalidationListeners = new Set<() => void>()

type Session = { generation: number; refresh?: string; access?: string }
type SessionRequest = InternalAxiosRequestConfig & { _session?: Session; _retry?: boolean }

function snapshot(): Session {
  return { generation: sessionGeneration, refresh: Cookies.get('refreshToken'), access: Cookies.get('accessToken') }
}

function isCurrent(session: Session): boolean {
  return session.generation === sessionGeneration && session.refresh === Cookies.get('refreshToken') &&
    (session.refresh !== undefined || session.access === Cookies.get('accessToken'))
}

function assertCurrent(session?: Session) {
  if (session && !isCurrent(session)) throw new axios.CanceledError('The login session changed. Please retry.')
}

export function clearSessionTokens() {
  sessionGeneration++
  Cookies.remove('accessToken')
  Cookies.remove('refreshToken')
  sessionInvalidationListeners.forEach(listener => listener())
}

export function subscribeSessionInvalidation(listener: () => void) {
  sessionInvalidationListeners.add(listener)
  return () => { sessionInvalidationListeners.delete(listener) }
}

export function setSessionTokens(access: string, refresh: string) {
  if (typeof access !== 'string' || !access.trim() || typeof refresh !== 'string' || !refresh.trim()) {
    throw new Error('Login did not return valid session credentials. Please try again.')
  }
  sessionGeneration++
  Cookies.set('accessToken', access, { expires: 1 })
  Cookies.set('refreshToken', refresh, { expires: 7 })
}

export async function logoutSession() {
  const token = Cookies.get('accessToken')
  // Invalidate pending requests before waiting for the server. An old logout
  // response must never clear a login completed while it was in flight.
  clearSessionTokens()
  if (token) {
    try {
      await axios.post(`${API_URL}/auth/logout`, {}, {
        headers: { Authorization: `Bearer ${token}`, 'X-Frontend-Service': FRONTEND }, timeout: 15000,
      })
    } catch {
      // Local logout remains effective when the old credential is already invalid.
    }
  }
}

export const api = axios.create({ baseURL: API_URL, withCredentials: true, headers: { 'Content-Type': 'application/json' } })

api.interceptors.request.use(config => {
  const request = config as SessionRequest
  if (request._session) assertCurrent(request._session)
  else request._session = snapshot()
  const token = Cookies.get('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  else config.headers.delete('Authorization')
  config.headers['X-Frontend-Service'] = FRONTEND
  return config
})

let refreshing: { session: Session; promise: Promise<void> } | undefined

function refreshSession(session: Session): Promise<void> {
  if (refreshing && refreshing.session.generation === session.generation && refreshing.session.refresh === session.refresh) {
    return refreshing.promise
  }
  const pending = { session, promise: Promise.resolve() }
  pending.promise = (async () => {
    try {
      const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken: session.refresh }, {
        headers: { 'X-Frontend-Service': FRONTEND }, timeout: 15000,
      })
      assertCurrent(session)
      const access = response.data?.accessToken
      if (typeof access !== 'string' || !access.trim()) throw new Error('Session renewal returned an invalid response.')
      Cookies.set('accessToken', access, { expires: 1 })
    } catch (error: any) {
      assertCurrent(session)
      if (error.response?.status === 401 || error.response?.status === 403) clearSessionTokens()
      // Preserve credentials on temporary outages; callers must not mistake a
      // 503 renewal failure for the expired request's original 401 response.
      throw error
    } finally {
      if (refreshing === pending) refreshing = undefined
    }
  })()
  refreshing = pending
  return pending.promise
}

api.interceptors.response.use(response => {
  assertCurrent((response.config as SessionRequest)._session)
  return response
}, async error => {
  const request = error.config as SessionRequest | undefined
  assertCurrent(request?._session)
  // A rejected login/code is not an expired protected request. Never replay it
  // or log the current user out merely because another login attempt failed.
  const authAction = /\/auth\/(?:login|direct-login|verify-code|request-code|revoke-all-sessions|refresh|logout)(?:[?#]|$)/.test(request?.url || '')
  if (error.response?.status !== 401 || !request || authAction) {
    throw error
  }
  if (request._retry || !request._session?.refresh) {
    clearSessionTokens()
    throw error
  }
  request._retry = true
  const session = request._session
  if (Cookies.get('accessToken') === session.access) await refreshSession(session)
  assertCurrent(session)
  return api(request)
})

export default api
