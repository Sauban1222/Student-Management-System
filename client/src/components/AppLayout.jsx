import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell, BookOpen, ChevronDown, Command, GraduationCap, LayoutDashboard,
  LogOut, Menu, Plus, Search, Settings, ShieldCheck, Users, X,
} from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { Avatar } from './ui.jsx'

const navigation = [
  { label: 'Overview', items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }] },
  { label: 'Workspace', items: [
    { label: 'Students', to: '/students', icon: GraduationCap },
    { label: 'Users', to: '/users', icon: Users, adminOnly: true },
  ] },
]

function Sidebar({ mobileOpen, onClose }) {
  const location = useLocation()
  const { students, dashboardStats, profile, isAdmin, notify } = useApp()
  return (
    <>
      {mobileOpen && <button className="mobile-backdrop" onClick={onClose} aria-label="Close navigation" />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <Link className="brand" to="/" onClick={onClose}>
            <span className="brand-mark"><GraduationCap size={21} strokeWidth={2.2} /></span>
            <span>edu<span className="brand-light">manage</span></span>
          </Link>
          <button className="icon-button mobile-close" onClick={onClose} aria-label="Close navigation"><X size={19} /></button>
        </div>
        <div className="school-switcher">
          <span className="school-avatar"><BookOpen size={17} /></span>
          <span className="school-copy"><strong>{profile.institution}</strong><small>Education workspace</small></span>
          <ChevronDown size={15} />
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map((group) => {
            const items = group.items.filter(({ adminOnly }) => !adminOnly || isAdmin)
            if (!items.length) return null
            return (
              <div className="nav-group" key={group.label}>
                <span className="nav-label">{group.label}</span>
                {items.map(({ label, to, icon: Icon }) => (
                  <NavLink key={to} to={to} end={to === '/'} onClick={onClose}
                    className={({ isActive }) => `nav-link ${isActive || (to === '/students' && location.pathname.startsWith('/students')) ? 'nav-active' : ''}`}>
                    <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
                    {label === 'Students' && <span className="nav-count">{dashboardStats?.totalStudents ?? students.length}</span>}
                  </NavLink>
                ))}
              </div>
            )
          })}
          <div className="nav-group">
            <span className="nav-label">Preferences</span>
            <NavLink to="/profile" onClick={onClose} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}>
              <Settings size={18} strokeWidth={1.8} /><span>Settings</span>
            </NavLink>
          </div>
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><ShieldCheck size={17} /></span>
            <strong>Need a hand?</strong>
            <p>Our team is here to help you get the most out of EduManage.</p>
            <button type="button" onClick={() => notify('Support is available at support@edumanage.example')}>Visit help center <span>↗</span></button>
          </div>
          <div className="sidebar-foot"><span className="online-dot" />All systems operational <span>v1.0</span></div>
        </div>
      </aside>
    </>
  )
}

function Topbar({ onMenu }) {
  const { profile, notify, logout } = useApp()
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const navigate = useNavigate()

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await logout()
      setProfileOpen(false)
      navigate('/login', { replace: true })
    } catch (error) {
      notify(getApiErrorMessage(error, 'Could not sign out. Please try again.'), 'error')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header className="topbar">
      <button className="icon-button menu-button" aria-label="Open navigation" onClick={onMenu}><Menu size={20} /></button>
      <div className="top-search">
        <Search size={17} />
        <input aria-label="Search EduManage" placeholder="Search anything..." onKeyDown={(event) => {
          if (event.key === 'Enter' && event.currentTarget.value.trim()) navigate(`/students?search=${encodeURIComponent(event.currentTarget.value.trim())}`)
        }} />
        <kbd><Command size={11} /> K</kbd>
      </div>
      <div className="topbar-right">
        <button className="button button-primary top-add" onClick={() => navigate('/students/new')}><Plus size={16} /> Add student</button>
        <div className="popover-anchor">
          <button className="icon-button notification-button" aria-label="Notifications" aria-expanded={notificationsOpen}
            onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false) }}>
            <Bell size={19} /><span className="notification-dot" />
          </button>
          {notificationsOpen && <div className="popover notification-popover">
            <div className="popover-heading"><strong>Notifications</strong><span>2 new</span></div>
            <div className="notification-item"><span className="notification-icon"><GraduationCap size={16} /></span><div><strong>New enrollment</strong><p>Olivia Rhye joined Computer Science.</p><small>10 minutes ago</small></div></div>
            <div className="notification-item"><span className="notification-icon notification-icon-warm"><Users size={16} /></span><div><strong>Invitation pending</strong><p>Sam Rivera has been invited to EduManage.</p><small>2 hours ago</small></div></div>
            <button className="popover-footer" onClick={() => { setNotificationsOpen(false); notify('You’re all caught up.') }}>Mark all as read</button>
          </div>}
        </div>
        <div className="popover-anchor">
          <button className="profile-trigger" aria-expanded={profileOpen} onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false) }}>
            <Avatar name={profile.name} color="indigo" />
            <span className="profile-trigger-copy"><strong>{profile.name}</strong><small>{profile.role}</small></span>
            <ChevronDown size={15} />
          </button>
          {profileOpen && <div className="popover profile-popover">
            <div className="profile-popover-head"><Avatar name={profile.name} color="indigo" /><span><strong>{profile.name}</strong><small>{profile.email}</small></span></div>
            <Link to="/profile" className="popover-link" onClick={() => setProfileOpen(false)}><Settings size={16} /> Account settings</Link>
            <button className="popover-link" onClick={handleSignOut} disabled={signingOut}>
              <LogOut size={16} /> {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>}
        </div>
      </div>
    </header>
  )
}

function Breadcrumbs() {
  const { pathname } = useLocation()
  const parts = pathname.split('/').filter(Boolean)
  const last = parts[parts.length - 1]
  const label = last === 'new' ? 'Add student' : last === 'edit' ? 'Edit student' : last
  return <div className="breadcrumbs"><Link to="/">Home</Link><span>/</span>{parts.length > 1 && <><Link to="/students">Students</Link><span>/</span></>}<span className="breadcrumb-current">{label ? label.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : 'Dashboard'}</span></div>
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { toast } = useApp()
  return (
    <div className="app-shell">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="main-shell">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className="main-content">
          <Breadcrumbs />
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
    const timer = window.setTimeout(() => setVisible(false), 3400)
    return () => window.clearTimeout(timer)
  }, [])
  if (!visible) return null
  return <div className={`toast toast-${toast.tone}`} role="status">{toast.message}</div>
}
