import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import BrandLogo from '../components/BrandLogo.jsx'

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col justify-between bg-white px-6 py-8 sm:px-12">
      <BrandLogo />

      <div className="mx-auto max-w-md py-16 text-center">
        <p className="font-mono-tabular text-5xl font-bold text-blue-600">404</p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-zinc-950">Page not found</h1>
        <p className="mt-2 text-sm text-zinc-600">
          We couldn’t find the page you’re looking for. It may have moved or no longer exists.
        </p>
        <div className="mt-6">
          <Link className="btn btn-primary" to="/">
            <ArrowLeft size={16} /> Back to dashboard
          </Link>
        </div>
      </div>

      <p className="text-xs text-zinc-500">EduManage Academic Registry</p>
    </main>
  )
}
