import { useEffect, useState } from 'react'
import {
  ArrowRight, BookOpen, CalendarDays, GraduationCap, Plus, RefreshCw, UserPlus, UserRoundX, Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, Button, LinkButton, PageHeader, SectionHeading, StatCard, StatusBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'

const rangeOptions = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'year', label: 'Current year' },
  { value: 'custom', label: 'Custom range' },
]

const numberFormatter = new Intl.NumberFormat()

function rangeDescription(range) {
  if (range.range === 'custom') return `${range.startDate} – ${range.endDate}`
  return rangeOptions.find((option) => option.value === range.range)?.label || 'Last 30 days'
}

function ChartEmptyState({ message = 'No records in this date range.' }) {
  return <div className="analytics-empty">{message}</div>
}

function AnalyticsPlaceholder({ error }) {
  if (error) return <ChartEmptyState message="Analytics could not be loaded for this period. Use Retry above to try again." />
  return (
    <div className="analytics-skeleton" aria-label="Loading analytics" aria-busy="true">
      <span className="skeleton" />
      <span className="skeleton" />
      <span className="skeleton" />
    </div>
  )
}

function DepartmentChart({ items, loading, error }) {
  return (
    <section className="panel analytics-panel">
      <SectionHeading title="Department distribution" description="Registrations by department for the selected period" />
      {loading || error
        ? <AnalyticsPlaceholder error={error} />
        : items.length === 0
          ? <ChartEmptyState />
          : <div className="distribution-list">
            {items.map((item, index) => (
              <div className="distribution-row" key={item.department}>
                <div className="distribution-label"><span>{item.department}</span><strong>{numberFormatter.format(item.count)}</strong></div>
                <div className="distribution-track" role="progressbar" aria-label={`${item.department} share`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={item.percentage}>
                  <span className={`distribution-fill distribution-color-${index % 5}`} style={{ width: `${item.percentage}%` }} />
                </div>
                <small>{item.percentage}%</small>
              </div>
            ))}
          </div>}
    </section>
  )
}

function StatusChart({ items, loading, error }) {
  const nonEmpty = items.filter((item) => item.count > 0)
  return (
    <section className="panel analytics-panel">
      <SectionHeading title="Student status" description="Current institution-wide student records" />
      {loading || error
        ? <AnalyticsPlaceholder error={error} />
        : nonEmpty.length === 0
          ? <ChartEmptyState message="Student status data will appear when records are added." />
          : <div className="distribution-list">
          {items.map((item) => (
            <div className="distribution-row" key={item.status}>
              <div className="distribution-label"><span>{item.status}</span><strong>{numberFormatter.format(item.count)}</strong></div>
              <div className="distribution-track" role="progressbar" aria-label={`${item.status} student share`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={item.percentage}>
                <span className={`status-distribution-fill status-fill-${item.status.toLowerCase()}`} style={{ width: `${item.percentage}%` }} />
              </div>
              <small>{item.percentage}%</small>
            </div>
          ))}
          </div>}
    </section>
  )
}

function EnrollmentTrendChart({ items, loading, error }) {
  const maxCount = Math.max(1, ...items.map((item) => item.count))
  const labelStride = Math.max(1, Math.ceil(items.length / 6))
  return (
    <section className="panel analytics-panel trend-panel">
      <SectionHeading title="Registration trends" description="Student records created in the selected period" />
      {loading || error
        ? <AnalyticsPlaceholder error={error} />
        : items.length === 0
          ? <ChartEmptyState message="Registration trends will appear when records exist in this period." />
          : <div className="trend-chart-scroll">
            <div className="trend-chart" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(12px, 1fr))` }} role="img" aria-label={`Registrations over time across ${items.length} ${items.length === 1 ? 'period' : 'periods'}`}>
              {items.map((item, index) => (
                <div className="trend-column" key={item.date} title={`${item.label}: ${item.count} ${item.count === 1 ? 'registration' : 'registrations'}`}>
                  <strong>{item.count || ''}</strong>
                  <span className="trend-bar-area"><span className="trend-bar" style={{ height: `${item.count ? Math.max(5, item.count / maxCount * 100) : 0}%` }} /></span>
                  <small>{index % labelStride === 0 || index === items.length - 1 ? item.label : ''}</small>
                </div>
              ))}
            </div>
            <ul className="sr-only">{items.map((item) => <li key={item.date}>{item.label}: {item.count} registrations</li>)}</ul>
          </div>}
    </section>
  )
}

function RecentRegistrations({ items, loading, error }) {
  return (
    <section className="panel recent-panel">
      <SectionHeading title="Recent registrations" description="The latest student records from this period"
        action={<Link className="text-button" to="/students">View all <ArrowRight size={15} /></Link>} />
      {loading || error
        ? <AnalyticsPlaceholder error={error} />
        : items.length === 0
          ? <div className="small-empty">No student registrations were found in this date range.</div>
          : <div className="table-scroll">
            <table className="data-table recent-table">
              <thead><tr><th>Student</th><th>Department</th><th>Enrolled</th><th>Status</th></tr></thead>
              <tbody>
                {items.map((student) => (
                  <tr key={student.id}>
                    <td>
                      <Link className="student-cell" to={`/students/${encodeURIComponent(student.id)}`}>
                        <Avatar name={student.name} color="indigo" />
                        <span><strong>{student.name}</strong><small>Student ID: {student.id}</small></span>
                      </Link>
                    </td>
                    <td><span className="department-text">{student.department || 'Unspecified'}</span></td>
                    <td className="date-cell">{student.enrollmentDate ? new Date(`${student.enrollmentDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                    <td><StatusBadge status={student.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
    </section>
  )
}

export default function Dashboard() {
  const { profile, dashboardStats, isAdmin, refreshDashboard } = useApp()
  const initialRange = dashboardStats?.dateRange?.range || '30d'
  const [rangeSelection, setRangeSelection] = useState(initialRange)
  const [startDate, setStartDate] = useState(dashboardStats?.dateRange?.startDate || '')
  const [endDate, setEndDate] = useState(dashboardStats?.dateRange?.endDate || '')
  const [appliedRange, setAppliedRange] = useState(() => initialRange === 'custom'
    ? { range: 'custom', startDate: dashboardStats.dateRange.startDate, endDate: dashboardStats.dateRange.endDate }
    : { range: initialRange })
  const [filterError, setFilterError] = useState('')
  const [requestError, setRequestError] = useState('')
  const [loading, setLoading] = useState(false)
  const [retryToken, setRetryToken] = useState(0)
  const statsMatchRange = Boolean(
    dashboardStats?.dateRange
    && dashboardStats.dateRange.range === appliedRange.range
    && (appliedRange.range !== 'custom'
      || (dashboardStats.dateRange.startDate === appliedRange.startDate && dashboardStats.dateRange.endDate === appliedRange.endDate)),
  )
  const periodLoading = loading || !statsMatchRange
  const periodError = Boolean(requestError && !statsMatchRange)
  const periodDescription = rangeDescription(appliedRange)

  useEffect(() => {
    if (statsMatchRange) return undefined

    const controller = new AbortController()
    setLoading(true)
    setRequestError('')
    refreshDashboard(appliedRange, controller.signal)
      .catch((error) => {
        if (!controller.signal.aborted) setRequestError(getApiErrorMessage(error, 'Dashboard analytics could not be loaded.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [appliedRange, refreshDashboard, retryToken, statsMatchRange])

  const firstName = profile.name.trim().split(/\s+/)[0] || 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const stats = dashboardStats
  const statusTotals = stats?.statusTotals || []

  function selectRange(event) {
    const range = event.target.value
    setRangeSelection(range)
    setFilterError('')
    if (range !== 'custom') setAppliedRange({ range })
  }

  function applyCustomRange(event) {
    event.preventDefault()
    if (!startDate || !endDate) {
      setFilterError('Choose both a start date and an end date.')
      return
    }
    if (startDate > endDate) {
      setFilterError('Start date must be on or before end date.')
      return
    }
    setFilterError('')
    setAppliedRange({ range: 'custom', startDate, endDate })
  }

  function retryAnalytics() {
    setRetryToken((current) => current + 1)
  }

  return (
    <>
      <PageHeader eyebrow={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        title={`${greeting}, ${firstName}`} description={`Here’s what’s happening at ${profile.institution} today.`}
        actions={<LinkButton to="/students/new"><Plus size={16} /> Add new student</LinkButton>} />

      <section className="dashboard-toolbar" aria-label="Dashboard analytics date range">
        <label className="dashboard-range-field">
          <span>Analytics period</span>
          <select value={rangeSelection} onChange={selectRange}>
            {rangeOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
          </select>
          <CalendarDays size={15} aria-hidden="true" />
        </label>
        {rangeSelection === 'custom' && (
          <form className="custom-range-form" onSubmit={applyCustomRange}>
            <label><span>From</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
            <label><span>To</span><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label>
            <Button type="submit" variant="secondary"><CalendarDays size={14} /> Apply dates</Button>
          </form>
        )}
        {filterError && <p className="dashboard-filter-error" role="alert">{filterError}</p>}
      </section>

      {periodError && (
        <div className="dashboard-error" role="alert">
          <span>{requestError}</span>
          <Button type="button" variant="secondary" onClick={retryAnalytics}><RefreshCw size={14} /> Retry</Button>
        </div>
      )}

      <div className="stats-grid dashboard-stats-grid">
        <StatCard label="Total students" value={stats ? numberFormatter.format(stats.totalStudents) : <span className="skeleton-value" />} note="All student records" icon={GraduationCap} tone="indigo" />
        <StatCard label="Active students" value={stats ? numberFormatter.format(stats.activeStudents) : <span className="skeleton-value" />} note="Current status" icon={Users} tone="green" />
        <StatCard label="New registrations" value={!stats || periodLoading ? <span className="skeleton-value" /> : numberFormatter.format(stats.newRegistrations)} note={periodDescription} icon={UserPlus} tone="blue" />
        <StatCard label="Inactive students" value={stats ? numberFormatter.format(stats.inactiveStudents) : <span className="skeleton-value" />} note="Current status" icon={UserRoundX} tone="amber" />
        <StatCard label="Pending students" value={stats ? numberFormatter.format(stats.pendingStudents) : <span className="skeleton-value" />} note="Current status" icon={Users} tone="violet" />
      </div>

      <div className="dashboard-main-grid">
        <RecentRegistrations items={stats?.recentRegistrations || []} loading={periodLoading} error={periodError} />
        <section className="panel quick-panel">
          <SectionHeading title="Quick actions" description="Get things done faster" />
          <Link className="quick-action" to="/students/new"><span className="quick-icon quick-icon-indigo"><UserPlus size={17} /></span><span><strong>Add a student</strong><small>Create a student record</small></span><ArrowRight size={16} /></Link>
          {isAdmin && <Link className="quick-action" to="/users"><span className="quick-icon quick-icon-green"><Users size={17} /></span><span><strong>Manage users</strong><small>Review your team access</small></span><ArrowRight size={16} /></Link>}
          <Link className="quick-action" to="/students"><span className="quick-icon quick-icon-amber"><BookOpen size={17} /></span><span><strong>View directory</strong><small>Browse all students</small></span><ArrowRight size={16} /></Link>
        </section>
      </div>

      <div className="dashboard-lower-grid">
        <DepartmentChart items={stats?.departmentTotals || []} loading={periodLoading} error={periodError} />
        <EnrollmentTrendChart items={stats?.enrollmentTrends || []} loading={periodLoading} error={periodError} />
        <StatusChart items={statusTotals} loading={!stats} error={Boolean(!stats && requestError)} />
      </div>
    </>
  )
}
