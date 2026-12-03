import { Link } from 'react-router-dom'
import { ArrowLeft, GraduationCap } from 'lucide-react'

export default function NotFound() {
  return (
    <main className="not-found-page">
      <Link to="/" className="brand"><span className="brand-mark"><GraduationCap size={21} /></span><span>edu<span className="brand-light">manage</span></span></Link>
      <div className="not-found-content"><span className="not-found-code">404</span><h1>Page not found</h1><p>We couldn’t find the page you’re looking for. It may have moved or no longer exists.</p><Link className="button button-primary" to="/"><ArrowLeft size={16} /> Back to dashboard</Link></div>
      <div className="not-found-bottom">© 2025 EduManage <span>Thoughtful tools for education.</span></div>
    </main>
  )
}
