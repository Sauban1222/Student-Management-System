import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown, GraduationCap, HelpCircle, LayoutDashboard,
  LogOut, Menu, Plus, Search, Settings, Users, X,
} from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import BrandLogo from './BrandLogo.jsx'
import { Avatar } from './ui.jsx'

const navigation = [
  { label: 'Overview', items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }] },
  {
    label: 'Registry',
    items: [
      { label: 'Students', to: '/students', icon: GraduationCap },
      { label: 'Team members', to: '/users', icon: Users, adminOnly: true },
    ],
  },
  { label: 'Account', items: [{ label: 'Settings', to: '/profile', icon: Settings }] },
]

function Sidebar({ mobileOpen, onClose, onSignOut, signingOut }) {
  const location = useLocation()
  const { students, dashboardStats, profile, isAdmin, notify } = useApp()

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-zinc-950/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-label="Close navigation"
        />
      )}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="flex items-center justify-between px-2">
          <BrandLogo onClick={onClose} />
          <button
            type="button"
            className="grid h-9 w-9 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-950 lg:hidden"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-6 border-b border-zinc-200 px-2 pb-4">
          <p className="truncate text-sm font-semibold text-zinc-950">{profile.institution || 'Workspace'}</p>
          <p className="mt-0.5 text-xs text-zinc-500">Academic registry</p>
        </div>

        <nav className="mt-6 flex-1 space-y-6 overflow-y-auto" aria-label="Main navigation">
          {navigation.map((group) => {
            const items = group.items.filter(({ adminOnly }) => !adminOnly || isAdmin)
            if (!items.length) return null
            return (
              <div key={group.label}>
                <p className="mb-2 px-3 text-xs font-medium text-zinc-400">{group.label}</p>
                <div className="space-y-1">
                  {items.map(({ label, to, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/'}
                      onClick={onClose}
                      className={({ isActive }) => {
                        const active = isActive || (to === '/students' && location.pathname.startsWith('/students'))
                        return `flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-blue-50 font-semibold text-blue-700'
                            : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'
                        }`
                      }}
                    >
                      <Icon size={18} strokeWidth={1.9} />
                      <span className="flex-1 truncate">{label}</span>
                      {label === 'Students' && (
                        <span className="font-mono-tabular text-xs font-medium text-zinc-500">
                          {dashboardStats?.totalStudents ?? students.length}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            )
          })}
        </nav>

        <div className="mt-auto space-y-1 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={() => notify('Support is available at support@edumanage.example')}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            <HelpCircle size={18} strokeWidth={1.9} />
            <span>Help & support</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            disabled={signingOut}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-zinc-600 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
          >
            <LogOut size={18} strokeWidth={1.9} />
            <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      </aside>
    </>
  )
}

function Breadcrumbs() {
  const { pathname } = useLocation()
  const parts = pathname.split('/').filter(Boolean)
  const last = parts[parts.length - 1]
  const label = last === 'new' ? 'Add student' : last === 'edit' ? 'Edit student' : last

  return (
    <nav className="hidden items-center gap-2 text-sm text-zinc-500 md:flex" aria-label="Breadcrumb">
      <Link to="/" className="hover:text-zinc-950">Home</Link>
      <span>/</span>
      {parts.length > 1 && (
        <>
          <Link to="/students" className="hover:text-zinc-950">Students</Link>
          <span>/</span>
        </>
      )}
      <span className="font-medium text-zinc-950">
        {label ? label.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : 'Dashboard'}
      </span>
    </nav>
  )
}

function Topbar({ onMenu, onSignOut, signingOut }) {
  const { profile } = useApp()
  const [profileOpen, setProfileOpen] = useState(false)
  const searchRef = useRef(null)
  const menuRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    function handleKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="topbar">
      <div className="flex min-w-0 items-center gap-4">
        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-100 lg:hidden"
          aria-label="Open navigation"
          onClick={onMenu}
        >
          <Menu size={19} />
        </button>
        <Breadcrumbs />
      </div>

      <div className="flex flex-1 items-center justify-end gap-4">
        <label className="relative flex h-10 w-full max-w-xs items-center rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-zinc-500 transition-colors focus-within:border-blue-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-600/15">
          <Search size={16} className="shrink-0 text-zinc-400" />
          <input
            ref={searchRef}
            aria-label="Search students"
            placeholder="Search students…"
            className="w-full min-w-0 bg-transparent px-2.5 text-sm text-zinc-950 outline-none placeholder:text-zinc-400"
            onKeyDown={(event) => {
              if (event.key === 'Enter' && event.currentTarget.value.trim()) {
                navigate(`/students?search=${encodeURIComponent(event.currentTarget.value.trim())}`)
              }
            }}
          />
          <kbd className="hidden shrink-0 rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono-tabular text-[11px] text-zinc-500 sm:inline-block">
            ⌘K
          </kbd>
        </label>

        <Link to="/students/new" className="btn btn-primary btn-sm hidden sm:inline-flex">
          <Plus size={16} /> Add student
        </Link>

        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            aria-expanded={profileOpen}
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2.5 rounded-lg p-1 text-left transition-colors hover:bg-zinc-100"
          >
            <Avatar name={profile.name} />
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-sm font-semibold text-zinc-950">{profile.name}</span>
              <span className="text-xs text-zinc-500">{profile.role}</span>
            </span>
            <ChevronDown size={15} className="hidden text-zinc-400 sm:block" />
          </button>

          {profileOpen && (
            <div className="panel absolute right-0 top-[calc(100%+8px)] z-40 w-60 p-2 shadow-lg">
              <div className="flex items-center gap-3 border-b border-zinc-200 px-2.5 py-2.5">
                <Avatar name={profile.name} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-950">{profile.name}</p>
                  <p className="truncate text-xs text-zinc-500">{profile.email}</p>
                </div>
              </div>
              <div className="mt-1 space-y-0.5">
                <Link
                  to="/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex h-10 items-center gap-2.5 rounded-lg px-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-100 hover:text-zinc-950"
                >
                  <Settings size={16} /> Account settings
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  disabled={signingOut}
                  className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  <LogOut size={16} /> {signingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const { toast, logout, notify } = useApp()
  const navigate = useNavigate()

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      notify(getApiErrorMessage(error, 'Could not sign out. Please try again.'), 'error')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onSignOut={handleSignOut}
        signingOut={signingOut}
      />
      <div className="main-shell">
        <Topbar
          onMenu={() => setMobileOpen(true)}
          onSignOut={handleSignOut}
          signingOut={signingOut}
        />
        <main className="main-content">
          <Outlet />
        </main>
      </div>
      {toast && <Toast key={toast.id} toast={toast} />}
    </div>
  )
}

function Toast({ toast }) {
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(false), 3600)
    return () => window.clearTimeout(timer)
  }, [])
  if (!visible) return null
  return <div className={`toast toast-${toast.tone}`} role="status">{toast.message}</div>
}
