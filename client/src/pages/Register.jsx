import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, GraduationCap, LoaderCircle, LockKeyhole } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { Button, TextField } from '../components/ui.jsx'

export default function Register() {
  const navigate = useNavigate()
  const location = useLocation()
  const { authError, notify, register } = useApp()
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
    <div className="auth-page auth-register">
      <div className="auth-aside">
        <Link className="brand auth-brand" to="/"><span className="brand-mark"><GraduationCap size={21} /></span><span>edu<span className="brand-light">manage</span></span></Link>
        <div className="auth-aside-content"><div className="auth-art"><span className="auth-art-sun" /><div className="auth-art-card"><span className="auth-art-mark"><GraduationCap size={22} /></span><div className="auth-art-lines"><i /><i /><i /></div><div className="auth-art-chart"><i /><i /><i /><i /><i /><i /><i /></div></div><span className="auth-art-dot auth-dot-one" /><span className="auth-art-dot auth-dot-two" /></div>
          <div className="auth-quote"><span>“</span><h2>One thoughtful workspace. A whole lot of possibility.</h2><p>Bring your campus operations together and make room for what matters.</p></div>
          <div className="auth-aside-footer"><span>© 2025 EduManage</span><span>Thoughtful tools for education.</span></div>
        </div>
      </div>
      <main className="auth-main">
        <div className="auth-main-top"><span>Already have an account?</span><Link to="/login">Sign in <ArrowRight size={14} /></Link></div>
        <div className="auth-form-wrap">
          <span className="auth-mobile-mark"><GraduationCap size={18} /></span><div className="eyebrow">GET STARTED</div><h1>Create your account</h1><p className="auth-subtitle">Start managing your institution in one place.</p>
          <form className="auth-form" onSubmit={submit}>
            <TextField label="Full name" autoComplete="name" placeholder="Alex Morgan" minLength={2} maxLength={100} value={form.name} onChange={(event) => { setError(''); setForm({ ...form, name: event.target.value }) }} required />
            <TextField label="Work email" type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" placeholder="name@school.edu" value={form.email} onChange={(event) => { setError(''); setForm({ ...form, email: event.target.value }) }} required />
            <TextField label="Institution name" placeholder="Your school or university" minLength={2} maxLength={120} value={form.institution} onChange={(event) => { setError(''); setForm({ ...form, institution: event.target.value }) }} />
            <label className="field"><span className="field-label">Password</span><span className="password-field"><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={(event) => { setError(''); setForm({ ...form, password: event.target.value }) }} required minLength={8} /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
            {(error || authError) && <div className="form-error" role="alert">{error || authError}</div>}
            <Button type="submit" className="auth-submit" disabled={submitting} aria-busy={submitting}>
              {submitting ? <>Creating account… <LoaderCircle size={16} className="animate-spin" /></> : <>Create account <ArrowRight size={16} /></>}
            </Button>
          </form>
          <p className="auth-terms register-terms">By creating an account, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</p>
        </div>
      </main>
    </div>
  )
}
