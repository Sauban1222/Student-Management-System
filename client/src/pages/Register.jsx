import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound } from 'lucide-react'
import AuthShowcase from '../components/AuthShowcase.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { Button } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'

export default function Register() {
  const navigate = useNavigate()
  const location = useLocation()
  const { authError, clearAuthError, notify, refreshSession, register } = useApp()
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', institution: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (form.password.length < 8 || new TextEncoder().encode(form.password).length > 72) {
      setError('Use at least 8 characters and no more than 72 UTF-8 bytes for your password.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await register(form)
      notify('Your EduManage workspace is ready.')
      const from = location.state?.from
      const pathname = typeof from?.pathname === 'string' && from.pathname.startsWith('/') && !from.pathname.startsWith('//')
        ? from.pathname
        : '/'
      const destination = ['/login', '/register', '/accept-invitation'].includes(pathname)
        ? '/'
        : `${pathname}${from?.search || ''}${from?.hash || ''}`
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-12">
      <AuthShowcase
        headline="Build your institution’s student registry in minutes."
        description="Set up your campus workspace, invite registrars or faculty, and track enrollment trends in real time."
      />

      <main className="flex flex-col justify-between bg-white px-6 py-8 sm:px-12 lg:col-span-7 lg:px-16 xl:col-span-6">
        <div className="flex items-center justify-between gap-4">
          <BrandLogo className="lg:invisible" />
          <p className="text-sm text-zinc-600">
            Already have an account?{' '}
            <Link to="/login" className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 hover:underline">
              Sign in <ArrowRight size={14} />
            </Link>
          </p>
        </div>

        <div className="mx-auto my-auto w-full max-w-[440px] py-8">
          <div className="border-b border-zinc-200 pb-6">
            <p className="text-xs font-semibold tracking-wide text-blue-600">Get started</p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-[34px]">
              Create your workspace
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Register an administrator account for your school or university.
            </p>
          </div>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            <label className="field">
              <span className="field-label">Full name</span>
              <div className="group relative flex items-center">
                <UserRound size={16} className="pointer-events-none absolute left-3.5 text-zinc-400 transition-colors group-focus-within:text-blue-600" />
                <span aria-hidden="true" className="pointer-events-none absolute left-10 h-4 w-px bg-zinc-200 transition-colors group-focus-within:bg-blue-200" />
                <input
                  className="text-input h-12 rounded-xl pl-[52px]"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  minLength={2}
                  maxLength={100}
                  value={form.name}
                  onChange={(event) => { setError(''); clearAuthError(); setForm({ ...form, name: event.target.value }) }}
                  required
                />
              </div>
            </label>

            <label className="field">
              <span className="field-label">Work email</span>
              <div className="group relative flex items-center">
                <Mail size={16} className="pointer-events-none absolute left-3.5 text-zinc-400 transition-colors group-focus-within:text-blue-600" />
                <span aria-hidden="true" className="pointer-events-none absolute left-10 h-4 w-px bg-zinc-200 transition-colors group-focus-within:bg-blue-200" />
                <input
                  className="text-input h-12 rounded-xl pl-[52px]"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="you@institution.edu"
                  value={form.email}
                  onChange={(event) => { setError(''); clearAuthError(); setForm({ ...form, email: event.target.value }) }}
                  required
                />
              </div>
            </label>

            <label className="field">
              <span className="field-label">Institution name</span>
              <div className="group relative flex items-center">
                <Building2 size={16} className="pointer-events-none absolute left-3.5 text-zinc-400 transition-colors group-focus-within:text-blue-600" />
                <span aria-hidden="true" className="pointer-events-none absolute left-10 h-4 w-px bg-zinc-200 transition-colors group-focus-within:bg-blue-200" />
                <input
                  className="text-input h-12 rounded-xl pl-[52px]"
                  placeholder="Your school or university"
                  minLength={2}
                  maxLength={120}
                  value={form.institution}
                  onChange={(event) => { setError(''); clearAuthError(); setForm({ ...form, institution: event.target.value }) }}
                  required
                />
              </div>
            </label>

            <label className="field">
              <div className="flex items-center justify-between">
                <span className="field-label">Password</span>
                <span className="text-xs text-zinc-400">8+ characters</span>
              </div>
              <div className="group relative flex items-center">
                <LockKeyhole size={16} className="pointer-events-none absolute left-3.5 text-zinc-400 transition-colors group-focus-within:text-blue-600" />
                <span aria-hidden="true" className="pointer-events-none absolute left-10 h-4 w-px bg-zinc-200 transition-colors group-focus-within:bg-blue-200" />
                <input
                  className="text-input h-12 rounded-xl pl-[52px] pr-12"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Create a secure password"
                  value={form.password}
                  onChange={(event) => { setError(''); clearAuthError(); setForm({ ...form, password: event.target.value }) }}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 grid h-8 w-8 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {(error || authError) && (
              <div className="form-error flex items-center justify-between gap-3" role="alert">
                <span>{error || authError}</span>
                {!error && authError && (
                  <button
                    type="button"
                    onClick={() => void refreshSession()}
                    className="shrink-0 font-semibold text-blue-600 hover:underline"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            <div className="pt-1">
              <Button type="submit" className="h-12 w-full rounded-xl text-sm" disabled={submitting} aria-busy={submitting}>
                {submitting ? (
                  <>Creating workspace… <LoaderCircle size={16} className="animate-spin" /></>
                ) : (
                  <>Create workspace <ArrowRight size={16} /></>
                )}
              </Button>
            </div>
          </form>
        </div>

        <p className="text-xs text-zinc-500">
          EduManage Academic Registry · Role-based student administration
        </p>
      </main>
    </div>
  )
}
