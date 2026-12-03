import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole } from 'lucide-react'
import AuthShowcase from '../components/AuthShowcase.jsx'
import BrandLogo from '../components/BrandLogo.jsx'
import { Button } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'

export default function AcceptInvitation() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { acceptInvitation } = useApp()
  const [showPassword, setShowPassword] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    if (new TextEncoder().encode(password).length > 72) {
      setError('Your password must be no more than 72 UTF-8 bytes.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await acceptInvitation({
        token: params.get('token'),
        password,
      })
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-12">
      <AuthShowcase
        headline="Join your institution’s academic workspace."
        description="Set your password to activate your account and collaborate on student records."
      />

      <main className="flex flex-col justify-between bg-white px-6 py-8 sm:px-12 lg:col-span-7 lg:px-16 xl:col-span-6">
        <div className="flex items-center justify-between gap-4">
          <BrandLogo className="lg:invisible" />
          <Link to="/login" className="text-sm font-semibold text-blue-600 hover:underline">
            Sign in
          </Link>
        </div>

        <div className="mx-auto my-auto w-full max-w-[440px] py-10">
          <div className="border-b border-zinc-200 pb-6">
            <p className="text-xs font-semibold tracking-wide text-blue-600">Team invitation</p>
            <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-[34px]">
              Set your password
            </h1>
            <p className="mt-2 text-sm text-zinc-600">
              Complete your EduManage account setup to access your institution’s directory.
            </p>
          </div>

          <form className="mt-7 space-y-5" onSubmit={submit}>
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
                  value={password}
                  onChange={(event) => { setError(''); setPassword(event.target.value) }}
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

            {error && <div className="form-error" role="alert">{error}</div>}

            <Button type="submit" className="h-12 w-full rounded-xl text-sm" disabled={submitting} aria-busy={submitting}>
              {submitting ? (
                <>Activating account… <LoaderCircle size={16} className="animate-spin" /></>
              ) : (
                <>Activate account <ArrowRight size={16} /></>
              )}
            </Button>
          </form>
        </div>

        <p className="text-xs text-zinc-500">
          EduManage Academic Registry · Role-based student administration
        </p>
      </main>
    </div>
  )
}
