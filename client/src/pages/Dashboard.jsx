import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock, GraduationCap, MinusCircle, Plus, RefreshCw, Search, Settings, UserPlus, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Avatar, Button, LinkButton, PageHeader, SectionHeading, StatCard, StatusBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'

const rangeOptions = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom' },
]

const numberFormatter = new Intl.NumberFormat()

const departmentColors = [
  'bg-blue-600',
  'bg-zinc-900',
  'bg-sky-500',
  'bg-amber-500',
  'bg-emerald-600',
]

function rangeDescription(range) {
  if (range.range === 'custom') return `${range.startDate} – ${range.endDate}`
  return rangeOptions.find((option) => option.value === range.range)?.label || '30 Days'
}

function ChartEmptyState({ message = 'No records in this date range.' }) {
  return (
    <div className="grid min-h-[160px] place-items-center rounded-lg border border-dashed border-zinc-200 bg-zinc-50 px-4 text-center text-sm text-zinc-500">
      {message}
    </div>
  )
}

function AnalyticsPlaceholder({ error }) {
  if (error) {
    return <ChartEmptyState message="Analytics could not be loaded for this period. Use Retry above to try again." />
  }
  return (
    <div className="flex h-[160px] items-end gap-3 px-2 py-4" aria-label="Loading analytics" aria-busy="true">
      <span className="skeleton h-2/5 w-full" />
      <span className="skeleton h-4/5 w-full" />
      <span className="skeleton h-3/5 w-full" />
      <span className="skeleton h-2/3 w-full" />
    </div>
  )
}

function DepartmentChart({ items, loading, error }) {
  return (
    <section className="panel p-6">
      <SectionHeading title="Department distribution" description="Registrations by academic department" />
      {loading || error ? (
        <AnalyticsPlaceholder error={error} />
      ) : items.length === 0 ? (
        <ChartEmptyState />
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => (
            <div key={item.department}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium text-zinc-700">{item.department}</span>
                <span className="font-mono-tabular shrink-0 text-xs text-zinc-600">
                  {numberFormatter.format(item.count)} ({item.percentage}%)
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-zinc-100"
                role="progressbar"
                aria-label={`${item.department} share`}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={item.percentage}
              >
                <div
                  className={`h-full rounded-full transition-all ${departmentColors[index % departmentColors.length]}`}
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function StatusChart({ items, loading, error }) {
  const nonEmpty = items.filter((item) => item.count > 0)
  const barColor = {
    Active: 'bg-emerald-600',
    Inactive: 'bg-zinc-400',
    Pending: 'bg-amber-500',
  }

  return (
    <section className="panel p-6">
      <SectionHeading title="Enrollment status" description="Institution-wide student standing" />
      {loading || error ? (
        <AnalyticsPlaceholder error={error} />
      ) : nonEmpty.length === 0 ? (
        <ChartEmptyState message="Student status data will appear when records are added." />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.status}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                <span className="font-medium text-zinc-700">{item.status}</span>
                <span className="font-mono-tabular text-xs text-zinc-600">
                  {numberFormatter.format(item.count)} ({item.percentage}%)
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-zinc-100"
                role="progressbar"
                aria-label={`${item.status} student share`}
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow={item.percentage}
              >
                <div
                  className={`h-full rounded-full transition-all ${barColor[item.status] || 'bg-zinc-500'}`}
                  style={{ width: `${item.percentage}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function EnrollmentTrendChart({ items, loading, error }) {
  const maxCount = Math.max(1, ...items.map((item) => item.count))
  const labelStride = Math.max(1, Math.ceil(items.length / 6))

  return (
    <section className="panel p-6">
      <SectionHeading title="Registration trends" description="Student records created in the selected period" />
      {loading || error ? (
        <AnalyticsPlaceholder error={error} />
      ) : items.length === 0 ? (
        <ChartEmptyState message="Registration trends will appear when records exist in this period." />
      ) : (
        <div className="overflow-x-auto pb-1">
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-[22px] bottom-[28px] flex flex-col justify-between" aria-hidden="true">
              <span className="border-t border-dashed border-zinc-200/80" />
              <span className="border-t border-dashed border-zinc-200/80" />
              <span className="border-t border-zinc-200" />
            </div>
            <div
              className="relative z-10 grid min-h-[168px] min-w-full gap-1.5"
              style={{ gridTemplateColumns: `repeat(${items.length}, minmax(14px, 1fr))` }}
              role="img"
              aria-label={`Registrations over time across ${items.length} ${items.length === 1 ? 'period' : 'periods'}`}
            >
              {items.map((item, index) => (
                <div
                  className="grid grid-rows-[18px_1fr_24px] items-end justify-items-center gap-1"
                  key={item.date}
                  title={`${item.label}: ${item.count} ${item.count === 1 ? 'registration' : 'registrations'}`}
                >
                  <span className="font-mono-tabular text-[11px] font-semibold text-zinc-700">
                    {item.count || ''}
                  </span>
                  <div className="flex h-24 w-full items-end justify-center">
                    <span
                      className={`w-full max-w-[22px] rounded-t-md transition-colors ${
                        item.count ? 'bg-blue-600 hover:bg-blue-700' : 'bg-zinc-100'
                      }`}
                      style={{ height: `${item.count ? Math.max(10, (item.count / maxCount) * 100) : 4}%` }}
                    />
                  </div>
                  <span className="whitespace-nowrap text-[11px] text-zinc-500">
                    {index % labelStride === 0 || index === items.length - 1 ? item.label : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <ul className="sr-only">
            {items.map((item) => (
              <li key={item.date}>{item.label}: {item.count} registrations</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function RecentRegistrations({ items, loading, error }) {
  return (
    <section className="panel overflow-hidden lg:col-span-2">
      <div className="flex items-center justify-between gap-4 px-6 py-5">
        <div>
          <h2 className="font-display text-base font-bold text-zinc-950">Recent registrations</h2>
          <p className="mt-0.5 text-xs text-zinc-500">Latest student records in the selected period</p>
        </div>
        <Link className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-blue-600 hover:text-blue-700" to="/students">
          View directory <ArrowRight size={15} />
        </Link>
      </div>

      {loading || error ? (
        <div className="px-6 pb-6">
          <AnalyticsPlaceholder error={error} />
        </div>
      ) : items.length === 0 ? (
        <div className="px-6 pb-6">
          <div className="flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-zinc-200 bg-zinc-50/70 px-4 py-6 text-center">
            <p className="text-sm text-zinc-500">No student registrations found in this period.</p>
            <LinkButton to="/students/new" size="sm">
              <Plus size={14} /> Add student
            </LinkButton>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Student</th>
                <th>Department</th>
                <th>Enrolled</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((student) => (
                <tr key={student.id}>
                  <td className="font-mono-tabular text-xs font-medium text-zinc-500">{student.id}</td>
                  <td>
                    <Link className="group flex items-center gap-3" to={`/students/${encodeURIComponent(student.id)}`}>
                      <Avatar name={student.name} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-zinc-950 group-hover:text-blue-600">{student.name}</p>
                        <p className="truncate text-xs text-zinc-500">{student.email}</p>
                      </div>
                    </Link>
                  </td>
                  <td className="text-sm text-zinc-700">{student.department || 'Unspecified'}</td>
                  <td className="font-mono-tabular whitespace-nowrap text-xs text-zinc-600">
                    {student.enrollmentDate
                      ? new Date(`${student.enrollmentDate}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                      : '—'}
                  </td>
                  <td><StatusBadge status={student.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default function Dashboard() {
  const { profile, dashboardStats, isAdmin, refreshDashboard } = useApp()
  const navigate = useNavigate()
  const [quickSearch, setQuickSearch] = useState('')
  const initialRange = dashboardStats?.dateRange?.range || '30d'
  const [rangeSelection, setRangeSelection] = useState(initialRange)
  const [startDate, setStartDate] = useState(dashboardStats?.dateRange?.startDate || '')
  const [endDate, setEndDate] = useState(dashboardStats?.dateRange?.endDate || '')
  const [appliedRange, setAppliedRange] = useState(() => (
    initialRange === 'custom'
      ? { range: 'custom', startDate: dashboardStats.dateRange.startDate, endDate: dashboardStats.dateRange.endDate }
      : { range: initialRange }
  ))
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

  function selectRange(range) {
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

  return (
    <>
      <PageHeader
        eyebrow={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        title={`${greeting}, ${firstName}`}
        description={`Enrollment overview and student activity for ${profile.institution}.`}
        actions={<LinkButton to="/students/new"><Plus size={16} /> Add new student</LinkButton>}
      />

      <section className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between" aria-label="Dashboard analytics date range">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1">
          {rangeOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => selectRange(option.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                rangeSelection === option.value
                  ? 'bg-zinc-950 text-white'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <form
          className="group relative flex w-full items-center lg:max-w-xs"
          onSubmit={(event) => {
            event.preventDefault()
            const term = quickSearch.trim()
            navigate(term ? `/students?search=${encodeURIComponent(term)}` : '/students')
          }}
        >
          <Search size={15} className="pointer-events-none absolute left-3.5 text-zinc-400 transition-colors group-focus-within:text-blue-600" />
          <input
            className="text-input h-10 rounded-xl pl-10 pr-20 text-sm"
            value={quickSearch}
            onChange={(event) => setQuickSearch(event.target.value)}
            placeholder="Find student by name or ID…"
            aria-label="Quick search students"
          />
          <button
            type="submit"
            className="absolute right-1.5 rounded-lg bg-zinc-950 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-blue-600"
          >
            Search
          </button>
        </form>
      </section>

      {rangeSelection === 'custom' && (
        <form className="panel mb-6 flex flex-wrap items-end gap-3 p-4" onSubmit={applyCustomRange}>
          <label className="field">
            <span className="text-xs font-medium text-zinc-500">From</span>
            <input className="text-input h-9" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label className="field">
            <span className="text-xs font-medium text-zinc-500">To</span>
            <input className="text-input h-9" type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
          </label>
          <Button type="submit" variant="secondary" size="sm">
            <CalendarDays size={14} /> Apply dates
          </Button>
        </form>
      )}

      {filterError && <p className="form-error mb-5" role="alert">{filterError}</p>}

      {periodError && (
        <div className="form-error mb-5 flex items-center justify-between gap-4" role="alert">
          <span>{requestError}</span>
          <Button type="button" variant="secondary" size="sm" onClick={() => setRetryToken((current) => current + 1)}>
            <RefreshCw size={14} /> Retry
          </Button>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={GraduationCap} label="Total students" value={stats ? numberFormatter.format(stats.totalStudents) : <span className="skeleton h-8 w-16" />} note="All student records" />
        <StatCard icon={CheckCircle2} label="Active students" value={stats ? numberFormatter.format(stats.activeStudents) : <span className="skeleton h-8 w-16" />} note="Currently enrolled" />
        <StatCard icon={UserPlus} label="New registrations" value={!stats || periodLoading ? <span className="skeleton h-8 w-16" /> : numberFormatter.format(stats.newRegistrations)} note={periodDescription} />
        <StatCard icon={MinusCircle} label="Inactive students" value={stats ? numberFormatter.format(stats.inactiveStudents) : <span className="skeleton h-8 w-16" />} note="On leave or alumni" />
        <StatCard icon={Clock} label="Pending review" value={stats ? numberFormatter.format(stats.pendingStudents) : <span className="skeleton h-8 w-16" />} note="Awaiting verification" />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <RecentRegistrations items={stats?.recentRegistrations || []} loading={periodLoading} error={periodError} />

        <section className="panel flex flex-col p-6">
          <SectionHeading title="Quick actions" description="Common administrative tasks" />
          <div className="divide-y divide-zinc-200">
            <Link className="group flex items-center justify-between gap-3 py-3.5 first:pt-1" to="/students/new">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
                  <UserPlus size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-950 group-hover:text-blue-600">Add a student</p>
                  <p className="text-xs text-zinc-500">Create a new enrollment record</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-zinc-400 group-hover:text-blue-600" />
            </Link>

            <Link className="group flex items-center justify-between gap-3 py-3.5" to="/students">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700">
                  <BookOpen size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-950 group-hover:text-blue-600">Browse directory</p>
                  <p className="text-xs text-zinc-500">Search, filter, and manage records</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-zinc-400 group-hover:text-blue-600" />
            </Link>

            {isAdmin && (
              <Link className="group flex items-center justify-between gap-3 py-3.5" to="/users">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700">
                    <Users size={17} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-zinc-950 group-hover:text-blue-600">Manage team</p>
                    <p className="text-xs text-zinc-500">Invite faculty and registrars</p>
                  </div>
                </div>
                <ArrowRight size={16} className="text-zinc-400 group-hover:text-blue-600" />
              </Link>
            )}

            <Link className="group flex items-center justify-between gap-3 py-3.5 last:pb-1" to="/profile">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700">
                  <Settings size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-zinc-950 group-hover:text-blue-600">Account settings</p>
                  <p className="text-xs text-zinc-500">Update institution profile</p>
                </div>
              </div>
              <ArrowRight size={16} className="text-zinc-400 group-hover:text-blue-600" />
            </Link>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <DepartmentChart items={stats?.departmentTotals || []} loading={periodLoading} error={periodError} />
        <EnrollmentTrendChart items={stats?.enrollmentTrends || []} loading={periodLoading} error={periodError} />
        <StatusChart items={statusTotals} loading={!stats} error={Boolean(!stats && requestError)} />
      </div>
    </>
  )
}
