import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 10_000,
  withCredentials: true,
})

export const SESSION_EXPIRED_EVENT = 'edumanage:session-expired'

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || ''
    const isSessionLookup = /\/auth\/(?:login|register|accept-invitation|me)$/.test(url)
    if (error.response?.status === 401 && !isSessionLookup && typeof window !== 'undefined') {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    return Promise.reject(error)
  },
)

export default api
