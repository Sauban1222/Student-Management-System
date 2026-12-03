import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, GraduationCap, LoaderCircle, LockKeyhole } from 'lucide-react'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { useApp } from '../context/AppContext.jsx'
import { Button } from '../components/ui.jsx'

export default function AcceptInvitation() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { acceptInvitation } = useApp()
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
    <main className="auth-page">
      <div className="auth-aside">
        <div className="brand auth-brand"><span className="brand-mark"><GraduationCap size={21} /></span><span>edu<span className="brand-light">manage</span></span></div>
      </div>
      <section className="auth-main">
        <div className="auth-form-wrap">
          <div className="eyebrow">TEAM INVITATION</div>
          <h1>Set your password</h1>
          <p className="auth-subtitle">Complete your EduManage account setup.</p>
          <form className="auth-form" onSubmit={submit}>
            <label className="field"><span className="field-label">Password</span><span className="password-field"><LockKeyhole size={16} /><input type="password" autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(event) => { setError(''); setPassword(event.target.value) }} required minLength={8} /></span></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <Button type="submit" className="auth-submit" disabled={submitting} aria-busy={submitting}>
              {submitting ? <>Activating account… <LoaderCircle size={16} className="animate-spin" /></> : <>Activate account <ArrowRight size={16} /></>}
            </Button>
          </form>
        </div>
      </section>
    </main>
  )
}
