import { Component, lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from '../context/AppContext.jsx'
import AppLayout from '../components/AppLayout.jsx'
import { PageLoadingSkeleton } from '../components/ui.jsx'
import Login from '../pages/Login.jsx'
import Register from '../pages/Register.jsx'

const CHUNK_RELOAD_KEY = 'edumanage_chunk_reloaded'

function isChunkLoadError(error) {
  const message = String(error?.message || error || '')
  return (
    error?.name === 'ChunkLoadError'
    || message.includes('Failed to fetch dynamically imported module')
    || message.includes('Importing a module script failed')
    || message.includes('error loading dynamically imported module')
  )
}

function lazyWithRetry(loader) {
  return lazy(async () => {
    try {
      const loaded = await loader()
      window.sessionStorage.removeItem(CHUNK_RELOAD_KEY)
      return loaded
    } catch (error) {
      if (isChunkLoadError(error) && !window.sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
        window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1')
        window.location.reload()
        return new Promise(() => {})
      }
      throw error
    }
  })
}

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, chunkError: false }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, chunkError: isChunkLoadError(error) }
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="grid min-h-screen place-items-center bg-white p-6 text-center">
          <div className="panel max-w-md p-8">
            <h1 className="font-display text-xl font-bold text-zinc-950">
              {this.state.chunkError ? 'New version available' : 'Something went wrong'}
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              {this.state.chunkError
                ? 'The application was updated. Reload the page to load the latest files.'
                : 'An unexpected rendering error occurred on this page.'}
            </p>
            <button
              type="button"
              className="btn btn-primary mt-6"
              onClick={() => {
                window.sessionStorage.removeItem(CHUNK_RELOAD_KEY)
                window.location.reload()
              }}
            >
              Reload page
            </button>
          </div>
        </main>
      )
    }
    return this.props.children
  }
}

const Dashboard = lazyWithRetry(() => import('../pages/Dashboard.jsx'))
const AcceptInvitation = lazyWithRetry(() => import('../pages/AcceptInvitation.jsx'))
const NotFound = lazyWithRetry(() => import('../pages/NotFound.jsx'))
const Profile = lazyWithRetry(() => import('../pages/Profile.jsx'))
const StudentDetails = lazyWithRetry(() => import('../pages/StudentDetails.jsx'))
const StudentFormPage = lazyWithRetry(() => import('../pages/StudentFormPage.jsx'))
const Students = lazyWithRetry(() => import('../pages/Students.jsx'))
const Unauthorized = lazyWithRetry(() => import('../pages/Unauthorized.jsx'))
const Users = lazyWithRetry(() => import('../pages/Users.jsx'))

function RequireAuth() {
  const { authLoading, isAuthenticated } = useApp()
  const location = useLocation()
  if (authLoading) return <PageLoadingSkeleton />
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location }} replace />
  return <Outlet />
}

function GuestOnly() {
  const { authLoading, isAuthenticated } = useApp()
  if (authLoading) return <PageLoadingSkeleton />
  if (isAuthenticated) return <Navigate to="/" replace />
  return <Outlet />
}

function RequireAdmin() {
  const { authUser } = useApp()
  if (authUser?.systemRole !== 'Admin') return <Navigate to="/unauthorized" replace />
  return <Outlet />
}

export default function App() {
  return (
    <AppProvider>
      <RouteErrorBoundary>
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>
            <Route path="/accept-invitation" element={<AcceptInvitation />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="students" element={<Students />} />
                <Route path="students/new" element={<StudentFormPage />} />
                <Route path="students/:studentId/edit" element={<StudentFormPage />} />
                <Route path="students/:studentId" element={<StudentDetails />} />
                <Route element={<RequireAdmin />}>
                  <Route path="users" element={<Users />} />
                </Route>
                <Route path="profile" element={<Profile />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </AppProvider>
  )
}
