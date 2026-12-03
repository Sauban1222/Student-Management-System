import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, MoreHorizontal, Search } from 'lucide-react'

export function Button({ children, variant = 'primary', className = '', ...props }) {
  return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>
}

export function PageHeader({ eyebrow, title, description, actions, backTo }) {
  return (
    <div className="page-heading">
      <div>
        {backTo && <Link className="back-link" to={backTo}>← Back</Link>}
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  )
}

export function Avatar({ name, initials, color = 'indigo', size = 'normal' }) {
  const letters = initials || name?.split(' ').map((part) => part[0]).slice(0, 2).join('')
  return <span aria-label={name} className={`avatar avatar-${color} avatar-${size}`}>{letters}</span>
}

export function StatusBadge({ status }) {
  const normalized = status?.toLowerCase() || 'unknown'
  return <span className={`status-badge status-${normalized}`}><span className="status-dot" />{status}</span>
}

export function StatCard({ label, value, change, note, icon: Icon, tone = 'indigo' }) {
  return (
    <section className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className={`stat-icon stat-icon-${tone}`}><Icon size={18} strokeWidth={1.8} /></span>
      </div>
      <div className="stat-value">{value}</div>
      {(change || note) && <div className="stat-foot">
        {change && <span className="stat-change"><ArrowUpRight size={14} />{change}</span>}
        {note && <span>{note}</span>}
      </div>}
    </section>
  )
}

export function EmptyState({ icon: Icon = Search, title, description, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon size={22} /></span>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  )
}

export function SectionHeading({ title, description, action }) {
  return (
    <div className="section-heading">
      <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
      {action}
    </div>
  )
}

export function TableEmptyRow({ colSpan, title = 'No results found', description = 'Try adjusting your search or filters.' }) {
  return <tr><td colSpan={colSpan}><EmptyState title={title} description={description} /></td></tr>
}

export function TableActions({ children }) {
  return <div className="table-actions">{children || <MoreHorizontal size={18} />}</div>
}

export function SelectField({ label, value, onChange, options, ...props }) {
  return (
    <label className="field">
      {label && <span className="field-label">{label}</span>}
      <span className="select-wrap">
        <select value={value} onChange={onChange} {...props}>
          {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
        </select>
        <ArrowDown className="select-arrow" size={14} />
      </span>
    </label>
  )
}

export function TextField({ label, hint, className = '', ...props }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field-label">{label}{props.required && <span className="required-indicator" aria-hidden="true"> *</span>}</span>}
      <input className="text-input" {...props} />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function SearchField({ value, onChange, placeholder = 'Search', className = '' }) {
  return (
    <label className={`search-field ${className}`}>
      <Search size={17} />
      <input type="search" value={value} onChange={onChange} placeholder={placeholder} aria-label={placeholder} />
      <kbd>⌘ K</kbd>
    </label>
  )
}

export function PageLoadingSkeleton() {
  return (
    <main className="loading-screen" aria-label="Loading page" aria-busy="true">
      <div className="loading-brand"><span className="brand-mark"><span /></span><span /></div>
      <div className="loading-content">
        <div className="skeleton skeleton-short" />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-description" />
        <div className="loading-stats">{[1, 2, 3, 4].map((item) => <div className="loading-card" key={item}><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div>)}</div>
        <div className="loading-table">{[1, 2, 3, 4, 5].map((item) => <div className="loading-row" key={item}><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div>)}</div>
      </div>
    </main>
  )
}

export function LinkButton({ to, children, variant = 'secondary', className = '' }) {
  return <Link to={to} className={`button button-${variant} ${className}`}>{children}</Link>
}

