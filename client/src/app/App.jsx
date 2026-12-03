import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from '../context/AppContext.jsx'
import AppLayout from '../components/AppLayout.jsx'
import { PageLoadingSkeleton } from '../components/ui.jsx'

const Dashboard = lazy(() => import('../pages/Dashboard.jsx'))
const AcceptInvitation = lazy(() => import('../pages/AcceptInvitation.jsx'))
const Login = lazy(() => import('../pages/Login.jsx'))
const NotFound = lazy(() => import('../pages/NotFound.jsx'))
const Profile = lazy(() => import('../pages/Profile.jsx'))
const Register = lazy(() => import('../pages/Register.jsx'))
const StudentDetails = lazy(() => import('../pages/StudentDetails.jsx'))
const StudentFormPage = lazy(() => import('../pages/StudentFormPage.jsx'))
const Students = lazy(() => import('../pages/Students.jsx'))
const Unauthorized = lazy(() => import('../pages/Unauthorized.jsx'))
const Users = lazy(() => import('../pages/Users.jsx'))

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
    </AppProvider>
  )
}
