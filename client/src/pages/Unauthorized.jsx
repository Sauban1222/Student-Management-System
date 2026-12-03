import { ArrowLeft, GraduationCap, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Unauthorized() {
  return (
    <main className="not-found-page">
      <Link to="/" className="brand">
        <span className="brand-mark"><GraduationCap size={21} /></span>
        <span>edu<span className="brand-light">manage</span></span>
      </Link>
      <div className="not-found-content">
        <span className="not-found-code">403</span>
        <ShieldAlert size={28} aria-hidden="true" />
        <h1>Access restricted</h1>
        <p>Your account does not have permission to view this page.</p>
        <Link className="button button-primary" to="/">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>
      </div>
      <div className="not-found-bottom">© 2025 EduManage <span>Thoughtful tools for education.</span></div>
    </main>
  )
}
