import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo.jsx'

export default function Unauthorized() {
  return (
    <main className="flex min-h-screen flex-col justify-between bg-white px-6 py-8 sm:px-12">
      <BrandLogo />

      <div className="mx-auto max-w-md py-16 text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
          <ShieldAlert size={24} aria-hidden="true" />
        </div>
        <p className="font-mono-tabular text-4xl font-bold text-zinc-950">403</p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-zinc-950">Access restricted</h1>
        <p className="mt-2 text-sm text-zinc-600">
          Your account does not have administrator permission to view this page.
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
