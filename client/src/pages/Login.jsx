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
  const { authError, login } = useApp()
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

  function fillDemoCredentials() {
    setError('')
    setForm({ email: 'alex.morgan@northstar.edu', password: 'Password123!' })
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
              Create an account <ArrowRight size={14} />
            </Link>
          </p>
        </div>

        <div className="mx-auto my-auto w-full max-w-[420px] py-10">
          <p className="text-sm font-semibold text-blue-600">Welcome back</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-950">
            Sign in to your workspace
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Enter your institutional credentials to access the student registry.
          </p>

          <form className="mt-7 space-y-5" onSubmit={submit}>
            <label className="field">
              <span className="field-label">Email address</span>
              <div className="relative flex items-center">
                <Mail size={16} className="pointer-events-none absolute left-3.5 text-zinc-400" />
                <input
                  className="text-input pl-10"
                  type="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="name@institution.edu"
                  value={form.email}
                  onChange={(event) => { setError(''); setForm({ ...form, email: event.target.value }) }}
                  required
                />
              </div>
            </label>

            <label className="field">
              <div className="flex items-center justify-between">
                <span className="field-label">Password</span>
                <button
                  type="button"
                  onClick={() => setError('Contact your workspace administrator to reset your password.')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative flex items-center">
                <LockKeyhole size={16} className="pointer-events-none absolute left-3.5 text-zinc-400" />
                <input
                  className="text-input pl-10 pr-11"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={form.password}
                  onChange={(event) => { setError(''); setForm({ ...form, password: event.target.value }) }}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 grid h-8 w-8 place-items-center rounded-md text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {(error || authError) && (
              <div className="form-error" role="alert">
                {error || authError}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={submitting} aria-busy={submitting}>
              {submitting ? (
                <>Signing in… <LoaderCircle size={16} className="animate-spin" /></>
              ) : (
                <>Sign in <ArrowRight size={16} /></>
              )}
            </Button>
          </form>

          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 text-xs text-zinc-600">
              <p className="font-semibold text-zinc-900">Demo administrator account</p>
              <p className="mt-0.5 truncate font-mono-tabular text-zinc-500">
                alex.morgan@northstar.edu · Password123!
              </p>
            </div>
            <Button type="button" variant="secondary" size="sm" onClick={fillDemoCredentials}>
              Use demo
            </Button>
          </div>
        </div>

        <p className="text-xs text-zinc-500">
          EduManage Academic Registry · Secure role-based student administration
        </p>
      </main>
    </div>
  )
}
