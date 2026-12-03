import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import api, { SESSION_EXPIRED_EVENT } from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'

const AppContext = createContext(null)
const sessionExpiredMessage = 'Your session has expired. Please sign in again.'

const emptyProfile = {
  name: '',
  email: '',
  role: 'User',
  phone: '',
  institution: '',
}

function toProfile(user) {
  return {
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    institution: user.institution || user.institutionName,
  }
}

export function AppProvider({ children }) {
  const [students, setStudents] = useState([])
  const [users, setUsers] = useState([])
  const [profile, setProfile] = useState(emptyProfile)
  const [authUser, setAuthUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [dashboardStats, setDashboardStats] = useState(null)
  const [toast, setToast] = useState(null)
  const sessionCheckStarted = useRef(false)

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() })
  }, [])

  const clearSession = useCallback((message = '') => {
    setAuthUser(null)
    setProfile(emptyProfile)
    setStudents([])
    setUsers([])
    setDashboardStats(null)
    setAuthError(message)
    setToast(null)
  }, [])

  const loadWorkspace = useCallback(async (user) => {
    const requests = [
      api.get('/students', { params: { limit: 10 } }),
      user.systemRole === 'Admin' ? api.get('/users', { params: { limit: 100 } }) : Promise.resolve(null),
      api.get('/dashboard/stats'),
    ]
    const [studentResponse, userResponse, dashboardResponse] = await Promise.all(requests)
    setStudents(studentResponse.data.data)
    setUsers(userResponse?.data.data || [])
    setDashboardStats(dashboardResponse.data.data)
  }, [])

  const establishSession = useCallback(async (user) => {
    let workspaceError = ''
    try {
      await loadWorkspace(user)
    } catch (error) {
      if (error.response?.status === 401) {
        clearSession(sessionExpiredMessage)
        throw error
      }
      workspaceError = 'You are signed in, but workspace data could not be loaded. Please try again.'
      notify(workspaceError, 'error')
    }

    setAuthUser(user)
    setProfile(toProfile(user))
    setAuthError(workspaceError)
    return user
  }, [clearSession, loadWorkspace, notify])

  const clearAuthError = useCallback(() => {
    setAuthError('')
  }, [])

  const refreshSession = useCallback(async () => {
    setAuthLoading(true)
    setAuthError('')
    const maxAttempts = 4
    try {
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
          const response = await api.get('/auth/me')
          const user = response.data?.data?.user
          if (!user) {
            throw new Error('Invalid session payload')
          }
          return await establishSession(user)
        } catch (error) {
          if (error.response?.status === 401) {
            clearSession(error.config?.url?.endsWith('/auth/me') ? '' : sessionExpiredMessage)
            return null
          }
          const isTransient = !error.response || error.response.status >= 502 || error.code === 'ECONNABORTED' || error.message === 'Invalid session payload'
          if (isTransient && attempt < maxAttempts) {
            await new Promise((resolve) => window.setTimeout(resolve, attempt * 1000))
            continue
          }
          clearSession(getApiErrorMessage(
            error,
            'Unable to reach the EduManage API. Check that the backend and MongoDB are running.',
          ))
          return null
        }
      }
      return null
    } finally {
      setAuthLoading(false)
    }
  }, [clearSession, establishSession])

  const login = useCallback(async (credentials) => {
    setAuthError('')
    const { data: { data: { user } } } = await api.post('/auth/login', {
      ...credentials,
      email: credentials.email.trim(),
    })
    return establishSession(user)
  }, [establishSession])

  const register = useCallback(async (details) => {
    setAuthError('')
    const { data: { data: { user } } } = await api.post('/auth/register', {
      ...details,
      name: details.name.trim(),
      email: details.email.trim(),
      institution: (details.institution || '').trim() || 'My Institution',
    })
    return establishSession(user)
  }, [establishSession])

  const acceptInvitation = useCallback(async ({ token, password }) => {
    setAuthError('')
    const { data: { data: { user } } } = await api.post('/auth/accept-invitation', { token, password })
    return establishSession(user)
  }, [establishSession])

  const updateProfile = useCallback(async (nextProfile) => {
    const { data: { data: { user } } } = await api.put('/users/me', {
      name: nextProfile.name.trim(),
      email: nextProfile.email.trim(),
      institution: nextProfile.institution.trim(),
      phone: nextProfile.phone.trim(),
    })
    setAuthUser(user)
    setProfile(toProfile(user))
    setUsers((current) => current.map((item) => ({
      ...item,
      ...(item.id === user.id ? user : {}),
      institution: user.institution,
      institutionName: user.institutionName,
      ...(item.id === user.id ? { lastActive: 'Recently active' } : {}),
    })))
    return user
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      if (error.response?.status !== 401) throw error
    }
    clearSession()
  }, [clearSession])

  const refreshStudents = useCallback(async () => {
    const { data: { data } } = await api.get('/students', { params: { limit: 10 } })
    setStudents(data)
  }, [])

  const refreshUsers = useCallback(async () => {
    const { data: { data } } = await api.get('/users', { params: { limit: 100 } })
    setUsers(data)
  }, [])

  const refreshDashboard = useCallback(async (params, signal) => {
    const { data: { data } } = await api.get('/dashboard/stats', { params, signal })
    setDashboardStats(data)
    return data
  }, [])

  useEffect(() => {
    const handleSessionExpired = () => clearSession(sessionExpiredMessage)
    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
  }, [clearSession])

  useEffect(() => {
    if (sessionCheckStarted.current) return
    sessionCheckStarted.current = true
    void refreshSession()
  }, [refreshSession])

  const value = useMemo(() => ({
    students,
    setStudents,
    users,
    setUsers,
    profile,
    updateProfile,
    authUser,
    authLoading,
    authError,
    clearAuthError,
    dashboardStats,
    login,
    register,
    acceptInvitation,
    refreshSession,
    refreshStudents,
    refreshUsers,
    refreshDashboard,
    logout,
    isAuthenticated: Boolean(authUser),
    isAdmin: authUser?.systemRole === 'Admin',
    toast,
    notify,
  }), [
    students, users, profile, updateProfile, authUser, authLoading, authError, clearAuthError, dashboardStats,
    login, register, acceptInvitation, refreshSession, refreshStudents, refreshUsers,
    refreshDashboard, logout, toast, notify,
  ])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useApp must be used within AppProvider.')
  return context
}
