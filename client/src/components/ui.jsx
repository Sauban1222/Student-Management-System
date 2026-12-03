import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, CheckCircle2, ChevronDown, Clock, MinusCircle, Search } from 'lucide-react'
import { BrandMark } from './BrandLogo.jsx'

export function Button({ children, variant = 'primary', size = 'md', className = '', ...props }) {
  return (
    <button className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`.trim()} {...props}>
      {children}
    </button>
  )
}

export function LinkButton({ to, children, variant = 'primary', size = 'md', className = '' }) {
  return (
    <Link to={to} className={`btn btn-${variant} ${size === 'sm' ? 'btn-sm' : ''} ${className}`.trim()}>
      {children}
    </Link>
  )
}

export function PageHeader({ eyebrow, title, description, actions, backTo }) {
  return (
    <header className="mb-7 flex flex-col gap-4 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backTo && (
          <Link to={backTo} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition-colors hover:text-blue-600">
            <ArrowLeft size={15} /> Back
          </Link>
        )}
        {eyebrow && <p className="mb-1 text-xs font-medium text-zinc-500">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-zinc-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
    </header>
  )
}

export function Avatar({ name, initials, tone = 'blue', size = 'normal' }) {
  const letters = initials || name?.split(' ').filter(Boolean).map((part) => part[0]).slice(0, 2).join('').toUpperCase() || '?'
  return (
    <span aria-label={name} className={`avatar ${tone === 'slate' ? 'avatar-slate' : ''} ${size === 'large' ? 'avatar-large' : ''}`}>
      {letters}
    </span>
  )
}

export function StatusBadge({ status }) {
  const normalized = status?.toLowerCase() || 'inactive'
  const Icon = normalized === 'active' ? CheckCircle2 : normalized === 'pending' ? Clock : MinusCircle
  return (
    <span className={`status-inline status-inline-${normalized}`}>
      <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
      <span>{status}</span>
    </span>
  )
}

export function StatCard({ label, value, change, note, icon: Icon }) {
  return (
    <section className="panel p-5 transition-colors hover:border-zinc-300">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-zinc-500">{label}</div>
        {Icon && (
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-zinc-50 text-zinc-500">
            <Icon size={15} />
          </span>
        )}
      </div>
      <div className="mt-2.5 font-mono-tabular text-2xl font-bold tracking-tight text-zinc-950 sm:text-[28px]">
        {value}
      </div>
      {(change || note) && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500">
          {change && (
            <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-700">
              <ArrowUpRight size={13} /> {change}
            </span>
          )}
          {note && <span className="truncate">{note}</span>}
        </div>
      )}
    </section>
  )
}

export function EmptyState({ icon: Icon = Search, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl border border-zinc-200 bg-zinc-50 text-zinc-500">
        <Icon size={20} />
      </div>
      <h3 className="font-display text-base font-semibold text-zinc-950">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-zinc-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function SectionHeading({ title, description, action }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        <h2 className="font-display text-base font-bold text-zinc-950">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-zinc-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function SelectField({ label, value, onChange, options, className = '', ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}</span>}
      <span className="select-wrap">
        <select className="select-input" value={value} onChange={onChange} {...props}>
          {options.map((option) => (
            <option value={option.value} key={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="select-arrow" size={15} aria-hidden="true" />
      </span>
    </label>
  )
}

export function TextField({ label, hint, className = '', ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && (
        <span className="field-label">
          {label}
          {props.required && <span className="ml-0.5 text-red-600" aria-hidden="true">*</span>}
        </span>
      )}
      <input className="text-input" {...props} />
      {hint && <span className="text-xs text-zinc-500">{hint}</span>}
    </label>
  )
}

export function PageLoadingSkeleton() {
  return (
    <main className="min-h-screen bg-white p-6 sm:p-10" aria-label="Loading page" aria-busy="true">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-3">
          <BrandMark size={32} />
          <span className="skeleton h-5 w-32" />
        </div>
        <div className="mt-10 space-y-3">
          <span className="skeleton h-4 w-28" />
          <span className="skeleton h-8 w-64" />
          <span className="skeleton h-4 w-80 max-w-full" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="panel space-y-3 p-5">
              <span className="skeleton h-3.5 w-24" />
              <span className="skeleton h-7 w-16" />
              <span className="skeleton h-3 w-32" />
            </div>
          ))}
        </div>
        <div className="panel mt-6 divide-y divide-zinc-200 px-5">
          {[1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="grid grid-cols-4 items-center gap-6 py-4">
              <span className="skeleton h-4 w-4/5" />
              <span className="skeleton h-4 w-3/5" />
              <span className="skeleton h-4 w-2/5" />
              <span className="skeleton h-4 w-16 justify-self-end" />
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
