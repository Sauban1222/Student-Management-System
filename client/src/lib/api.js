import axios from 'axios'

const TOKEN_STORAGE_KEY = 'edumanage_token'

function getStoredToken() {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage.getItem(TOKEN_STORAGE_KEY) : null
  } catch {
    return null
  }
}

function setStoredToken(token) {
  try {
    if (typeof window === 'undefined') return
    if (token) window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    else window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage access errors in restricted frames
  }
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10_000,
  withCredentials: true,
})

export const SESSION_EXPIRED_EVENT = 'edumanage:session-expired'

api.interceptors.request.use((config) => {
  const token = getStoredToken()
  if (token && !config.headers?.Authorization) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    const headerToken = response.headers?.['x-auth-token']
    if (headerToken) {
      setStoredToken(headerToken)
    }
    if (response.config?.url?.endsWith('/auth/logout')) {
      setStoredToken(null)
    }
    return response
  },
  (error) => {
    const url = error.config?.url || ''
    const isSessionLookup = /\/auth\/(?:login|register|accept-invitation|me)$/.test(url)
    if (error.response?.status === 401) {
      setStoredToken(null)
      if (!isSessionLookup && typeof window !== 'undefined') {
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
      }
    }
    return Promise.reject(error)
  },
)

export default api
