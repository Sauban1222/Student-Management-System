import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from 'lucide-react'
import AuthShowcase from '../components/AuthShowcase.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { Button } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { authError, clearAuthError, login, refreshSession } = useApp()
  const [showPassword, setShowPassword] = useState(false)
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(form)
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
      <AuthShowcase />

      <main className="flex flex-col justify-between bg-white px-6 py-8 sm:px-12 lg:col-span-7 lg:px-16 xl:col-span-6">
        <div className="flex items-center justify-between gap-4">
          <BrandLogo className="lg:invisible" />
          <p className="text-sm text-zinc-600">
            New to EduManage?{' '}
            <Link to="/register" className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700 hover:underline">
              Create workspace <ArrowRight size={14} />
            </Link>
          </p>
        </div>

        <div className="mx-auto my-auto w-full max-w-[440px] py-10">
          <div className="border-b border-zinc-200 pb-6">
            <p className="text-xs font-semibold tracking-wide text-blue-600">Sign in</p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-[34px]">
              Access your workspace
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Enter your institutional credentials to open the student registry.
            </p>
          </div>

          <form className="mt-7 space-y-5" onSubmit={submit}>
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
              <span className="field-label">Password</span>
              <div className="group relative flex items-center">
                <LockKeyhole size={16} className="pointer-events-none absolute left-3.5 text-zinc-400 transition-colors group-focus-within:text-blue-600" />
                <span aria-hidden="true" className="pointer-events-none absolute left-10 h-4 w-px bg-zinc-200 transition-colors group-focus-within:bg-blue-200" />
                <input
                  className="text-input h-12 rounded-xl pl-[52px] pr-12"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(event) => { setError(''); clearAuthError(); setForm({ ...form, password: event.target.value }) }}
                  required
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
                  <>Signing in… <LoaderCircle size={16} className="animate-spin" /></>
                ) : (
                  <>Sign in <ArrowRight size={16} /></>
                )}
              </Button>
            </div>
          </form>

          <p className="mt-6 text-center text-xs text-zinc-500">
            Setting up a new school or campus?{' '}
            <Link to="/register" className="font-semibold text-zinc-950 hover:text-blue-600 hover:underline">
              Register an administrator account
            </Link>
          </p>
        </div>

        <p className="text-xs text-zinc-500">
          EduManage Academic Registry · Role-based student administration
        </p>
      </main>
    </div>
  )
}
