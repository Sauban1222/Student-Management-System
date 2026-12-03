import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, GraduationCap, LoaderCircle, LockKeyhole } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { Button, TextField } from '../components/ui.jsx'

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

  return (
    <div className="auth-page">
      <div className="auth-aside">
        <Link className="brand auth-brand" to="/"><span className="brand-mark"><GraduationCap size={21} /></span><span>edu<span className="brand-light">manage</span></span></Link>
        <div className="auth-aside-content"><div className="auth-art"><span className="auth-art-sun" /><div className="auth-art-card"><span className="auth-art-mark"><GraduationCap size={22} /></span><div className="auth-art-lines"><i /><i /><i /></div><div className="auth-art-chart"><i /><i /><i /><i /><i /><i /><i /></div></div><span className="auth-art-dot auth-dot-one" /><span className="auth-art-dot auth-dot-two" /></div>
          <div className="auth-quote"><span>“</span><h2>Better learning starts with a clearer picture.</h2><p>Keep your students, your team, and your whole campus moving forward.</p></div>
          <div className="auth-aside-footer"><span>© 2025 EduManage</span><span>Thoughtful tools for education.</span></div>
        </div>
      </div>
      <main className="auth-main">
        <div className="auth-main-top"><span>New to EduManage?</span><Link to="/register">Create an account <ArrowRight size={14} /></Link></div>
        <div className="auth-form-wrap">
          <span className="auth-mobile-mark"><GraduationCap size={18} /></span><div className="eyebrow">WELCOME BACK</div><h1>Sign in to your account</h1><p className="auth-subtitle">Welcome back! Please enter your details.</p>
          <form className="auth-form" onSubmit={submit}>
            <TextField label="Email address" type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" placeholder="name@school.edu" value={form.email} onChange={(event) => { setError(''); setForm({ ...form, email: event.target.value }) }} required />
            <label className="field"><span className="field-label">Password</span><span className="password-field"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Enter your password" value={form.password} onChange={(event) => { setError(''); setForm({ ...form, password: event.target.value }) }} required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            <div className="auth-form-options"><span className="check-label">Secure session</span><button type="button" className="text-button" onClick={() => setError('Password reset is not available yet.')}>Forgot password?</button></div>
            {(error || authError) && <div className="form-error" role="alert">{error || authError}</div>}
            <Button type="submit" className="auth-submit" disabled={submitting} aria-busy={submitting}>
              {submitting ? <>Signing in… <LoaderCircle size={16} className="animate-spin" /></> : <>Sign in <ArrowRight size={16} /></>}
            </Button>
          </form>
          <p className="auth-terms">By signing in, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</p>
        </div>
      </main>
    </div>
  )
}
