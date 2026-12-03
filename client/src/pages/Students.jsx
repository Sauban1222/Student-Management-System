import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowDownUp, ChevronFirst, ChevronLast, ChevronLeft, ChevronRight, Eye,
  Filter, LoaderCircle, Pencil, Plus, Search, Trash2, Users,
} from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import api from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import {
  Avatar, Button, EmptyState, LinkButton, PageHeader, SelectField, StatusBadge,
  TextField,
} from '../components/ui.jsx'

const pageSizes = [10, 25, 50, 100]
const sortFields = [
  { value: 'enrollmentDate', label: 'Enrollment date' },
  { value: 'name', label: 'Student name' },
  { value: 'studentId', label: 'Student ID' },
  { value: 'department', label: 'Department' },
  { value: 'status', label: 'Status' },
]

const emptyFilters = {
  department: '',
  course: '',
  year: '',
  status: '',
  enrollmentFrom: '',
  enrollmentTo: '',
}

function studentDate(value, options) {
  if (!value) return '—'
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-US', options)
}

function SortHeading({ field, label, sortBy, sortOrder, onSort }) {
  const active = sortBy === field
  const direction = active ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none'
  return (
    <th aria-sort={direction}>
      <button className="sort-heading" onClick={() => onSort(field)} aria-label={`Sort by ${label}${active ? `, currently ${direction}` : ''}`}>
        {label}<ArrowDownUp size={13} className={active ? 'sort-heading-active' : ''} />
      </button>
    </th>
  )
}

export default function Students() {
  const { setStudents, notify, refreshDashboard } = useApp()
  const [searchParams, setSearchParams] = useSearchParams()
  const paramsKey = searchParams.toString()
  const search = searchParams.get('search') || ''
  const department = searchParams.get('department') || ''
  const course = searchParams.get('course') || ''
  const year = searchParams.get('year') || ''
  const status = searchParams.get('status') || ''
  const enrollmentFrom = searchParams.get('enrollmentFrom') || ''
  const enrollmentTo = searchParams.get('enrollmentTo') || ''
  const rawPage = Number(searchParams.get('page') || 1)
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const rawLimit = Number(searchParams.get('limit') || 10)
  const limit = pageSizes.includes(rawLimit) ? rawLimit : 10
  const allowedSortFields = sortFields.map(({ value }) => value)
  const requestedSort = searchParams.get('sortBy')
  const sortBy = allowedSortFields.includes(requestedSort) ? requestedSort : 'enrollmentDate'
  const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc'

  const [searchDraft, setSearchDraft] = useState(search)
  const [filterDraft, setFilterDraft] = useState({
    department, course, year, status, enrollmentFrom, enrollmentTo,
  })
  const [records, setRecords] = useState([])
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, pages: 0 })
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [filterError, setFilterError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const updateParams = useCallback((updates, { resetPage = true } = {}) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '') next.delete(key)
      else next.set(key, String(value))
    })
    if (resetPage && !Object.prototype.hasOwnProperty.call(updates, 'page')) next.delete('page')
    setSearchParams(next, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    setSearchDraft(search)
    setFilterDraft({ department, course, year, status, enrollmentFrom, enrollmentTo })
  }, [paramsKey, search, department, course, year, status, enrollmentFrom, enrollmentTo])

  useEffect(() => {
    const normalized = searchDraft.trim()
    if (normalized === search) return undefined
    const timer = window.setTimeout(() => {
      updateParams({ search: normalized || null })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [searchDraft, search, updateParams])

  useEffect(() => {
    const controller = new AbortController()
    const query = { page, limit, sortBy, sortOrder }
    if (search) query.search = search
    if (department) query.department = department
    if (course) query.course = course
    if (year) query.year = year
    if (status) query.status = status
    if (enrollmentFrom) query.enrollmentFrom = enrollmentFrom
    if (enrollmentTo) query.enrollmentTo = enrollmentTo

    setLoading(true)
    setLoadError('')
    api.get('/students', { params: query, signal: controller.signal })
      .then(({ data: { data, meta: responseMeta } }) => {
        setRecords(data)
        setMeta(responseMeta)
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(getApiErrorMessage(error))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [
    page, limit, sortBy, sortOrder, search, department, course, year, status,
    enrollmentFrom, enrollmentTo, reloadKey,
  ])

  useEffect(() => {
    if (loading) return
    if (meta.pages > 0 && page > meta.pages) {
      updateParams({ page: meta.pages }, { resetPage: false })
    } else if (meta.pages === 0 && page !== 1) {
      updateParams({ page: null }, { resetPage: false })
    }
  }, [loading, meta.pages, page, updateParams])

  const activeFilterCount = [
    search, department, course, year, status, enrollmentFrom, enrollmentTo,
  ].filter(Boolean).length
  const pageCount = Math.max(1, meta.pages)
  const pageWindowStart = Math.max(1, Math.min(page - 2, pageCount - 4))
  const visiblePages = Array.from({ length: Math.min(5, pageCount) }, (_, index) => pageWindowStart + index)
  const firstResult = meta.total ? (page - 1) * limit + 1 : 0
  const lastResult = Math.min(page * limit, meta.total)

  function applyFilters(event) {
    event.preventDefault()
    setFilterError('')
    if (filterDraft.enrollmentFrom && filterDraft.enrollmentTo && filterDraft.enrollmentFrom > filterDraft.enrollmentTo) {
      setFilterError('The start date must be on or before the end date.')
      return
    }
    updateParams(filterDraft)
  }

  function clearFilters() {
    setFilterError('')
    setSearchDraft('')
    setFilterDraft(emptyFilters)
    updateParams({
      search: null,
      ...emptyFilters,
    })
  }

  function changeSort(field) {
    updateParams({
      sortBy: field,
      sortOrder: sortBy === field && sortOrder === 'asc' ? 'desc' : 'asc',
    })
  }

  async function removeStudent() {
    if (!deleteTarget || deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      await api.delete(`/students/${deleteTarget.id}`)
      const deleted = deleteTarget
      setDeleteTarget(null)
      setRecords((current) => current.filter((student) => student.id !== deleted.id))
      setStudents((current) => current.filter((student) => student.id !== deleted.id))
      notify(`${deleted.name} was removed from the student directory.`)
      if (records.length === 1 && page > 1) {
        updateParams({ page: page - 1 }, { resetPage: false })
      } else {
        setReloadKey((current) => current + 1)
      }
      refreshDashboard().catch(() => {
        notify('Student was deleted, but dashboard statistics could not be refreshed.', 'error')
      })
    } catch (error) {
      setDeleteError(getApiErrorMessage(error))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <PageHeader eyebrow="Directory" title="Students" description="Manage your student records, enrollment, and academic information."
        actions={<LinkButton to="/students/new"><Plus size={16} /> Add student</LinkButton>} />
      <section className="panel student-list-panel">
        <div className="directory-heading">
          <div className="directory-title">
            <span className="directory-icon"><Users size={18} /></span>
            <div><h2>All students</h2><p>{loading ? 'Updating directory…' : `${meta.total} student records`}</p></div>
          </div>
          <span className="table-export-hint">Results are loaded from your institution database</span>
        </div>
        <div className="table-toolbar student-toolbar">
          <label className="search-field directory-search">
            <Search size={16} />
            <input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)}
              placeholder="Search name, ID, email, department or course…" aria-label="Search students" />
          </label>
          <div className="filter-group student-list-controls">
            <SelectField label="Status" value={status} onChange={(event) => updateParams({ status: event.target.value })}
              aria-label="Filter by status" options={[
                { value: '', label: 'All statuses' },
                ...['Active', 'Inactive', 'Pending'].map((value) => ({ value, label: value })),
              ]} />
            <SelectField label="Sort by" value={sortBy} onChange={(event) => updateParams({ sortBy: event.target.value })}
              aria-label="Sort students by" options={sortFields} />
            <button className="sort-order-button" type="button" onClick={() => updateParams({ sortOrder: sortOrder === 'asc' ? 'desc' : 'asc' })}
              aria-label={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}>
              <ArrowDownUp size={15} /> {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            </button>
          </div>
        </div>
        <form className="advanced-filters" onSubmit={applyFilters}>
          <div className="advanced-filter-fields">
            <TextField label="Department" value={filterDraft.department} maxLength={100} placeholder="Any department"
              onChange={(event) => setFilterDraft((current) => ({ ...current, department: event.target.value }))} />
            <TextField label="Course / program" value={filterDraft.course} maxLength={120} placeholder="Any course"
              onChange={(event) => setFilterDraft((current) => ({ ...current, course: event.target.value }))} />
            <TextField label="Academic year" value={filterDraft.year} maxLength={40} placeholder="Any year"
              onChange={(event) => setFilterDraft((current) => ({ ...current, year: event.target.value }))} />
            <TextField label="Enrolled from" type="date" max={filterDraft.enrollmentTo || undefined}
              value={filterDraft.enrollmentFrom}
              onChange={(event) => setFilterDraft((current) => ({ ...current, enrollmentFrom: event.target.value }))} />
            <TextField label="Enrolled to" type="date" min={filterDraft.enrollmentFrom || undefined}
              value={filterDraft.enrollmentTo}
              onChange={(event) => setFilterDraft((current) => ({ ...current, enrollmentTo: event.target.value }))} />
          </div>
          {filterError && <p className="filter-error" role="alert">{filterError}</p>}
          <div className="advanced-filter-actions">
            {activeFilterCount > 0 && <span className="active-filter-count"><Filter size={13} /> {activeFilterCount} active {activeFilterCount === 1 ? 'filter' : 'filters'}</span>}
            <Button type="button" variant="secondary" onClick={clearFilters}>Clear filters</Button>
            <Button type="submit"><Filter size={14} /> Apply filters</Button>
          </div>
        </form>
        {loadError && <div className="form-error student-load-error" role="alert">{loadError}</div>}
        <div className="table-scroll desktop-students-table">
          <table className="data-table students-table">
            <thead>
              <tr>
                <SortHeading field="studentId" label="Student ID" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} />
                <SortHeading field="name" label="Student name" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} />
                <SortHeading field="department" label="Department" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} />
                <th>Course</th>
                <SortHeading field="enrollmentDate" label="Enrollment date" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} />
                <SortHeading field="status" label="Status" sortBy={sortBy} sortOrder={sortOrder} onSort={changeSort} />
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan={7}><div className="student-table-loading" role="status"><LoaderCircle size={17} className="animate-spin" /> Loading students…</div></td></tr>
                : loadError ? <tr><td colSpan={7}><EmptyState title="Could not load students" description="Check your connection and try again."
                  action={<Button variant="secondary" onClick={() => setReloadKey((current) => current + 1)}>Retry</Button>} /></td></tr>
                  : records.length ? records.map((student) => (
                    <tr key={student.id}>
                      <td><span className="id-text">{student.id}</span></td>
                      <td><Link className="student-cell" to={`/students/${student.id}`}><Avatar name={student.name} /><span><strong>{student.name}</strong><small>{student.email}</small></span></Link></td>
                      <td><span className="department-text">{student.department}</span></td>
                      <td><span className="course-text">{student.course}</span></td>
                      <td className="date-cell">{studentDate(student.enrollmentDate, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td><StatusBadge status={student.status} /></td>
                      <td><div className="row-actions">
                        <Link to={`/students/${student.id}`} className="row-action" aria-label={`View ${student.name}`} title="View profile"><Eye size={16} /></Link>
                        <Link to={`/students/${student.id}/edit`} className="row-action" aria-label={`Edit ${student.name}`} title="Edit student"><Pencil size={15} /></Link>
                        <button className="row-action row-action-danger" onClick={() => { setDeleteError(''); setDeleteTarget(student) }} aria-label={`Delete ${student.name}`} title="Delete student"><Trash2 size={15} /></button>
                      </div></td>
                    </tr>
                  )) : <tr><td colSpan={7}><EmptyState
                    title={activeFilterCount ? 'No matching students' : 'No students yet'}
                    description={activeFilterCount ? 'Try adjusting your search or filters.' : 'Add a student to start building your directory.'}
                    action={activeFilterCount
                      ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
                      : <LinkButton to="/students/new"><Plus size={14} /> Add student</LinkButton>}
                  /></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="students-mobile-list" aria-label="Student records">
          {loading ? <div className="student-table-loading" role="status"><LoaderCircle size={17} className="animate-spin" /> Loading students…</div>
            : loadError ? <EmptyState title="Could not load students" description="Check your connection and try again."
              action={<Button variant="secondary" onClick={() => setReloadKey((current) => current + 1)}>Retry</Button>} />
              : records.length ? records.map((student) => (
                <article className="student-mobile-card" key={student.id}>
                  <div className="student-mobile-main">
                    <Avatar name={student.name} />
                    <div><Link to={`/students/${student.id}`}><strong>{student.name}</strong></Link><small>{student.email}</small><small>{student.id}</small></div>
                    <StatusBadge status={student.status} />
                  </div>
                  <div className="student-mobile-meta"><span>{student.department}</span><span>{student.course}</span><span>{studentDate(student.enrollmentDate, { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
                  <div className="student-mobile-actions">
                    <Link to={`/students/${student.id}`}><Eye size={15} /> View</Link>
                    <Link to={`/students/${student.id}/edit`}><Pencil size={15} /> Edit</Link>
                    <button onClick={() => { setDeleteError(''); setDeleteTarget(student) }}><Trash2 size={15} /> Delete</button>
                  </div>
                </article>
              )) : <EmptyState
                title={activeFilterCount ? 'No matching students' : 'No students yet'}
                description={activeFilterCount ? 'Try adjusting your search or filters.' : 'Add a student to start building your directory.'}
                action={activeFilterCount
                  ? <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
                  : <LinkButton to="/students/new"><Plus size={14} /> Add student</LinkButton>}
              />}
        </div>
        <div className="table-footer">
          <span>Showing <strong>{firstResult}–{lastResult}</strong> of <strong>{meta.total}</strong> students</span>
          <div className="table-footer-controls">
            <SelectField label="Rows" value={limit} onChange={(event) => updateParams({ limit: event.target.value })}
              aria-label="Rows per page" options={pageSizes.map((value) => ({ value, label: String(value) }))} />
            <div className="pagination">
              <span className="pagination-summary">{meta.pages ? `Page ${page} of ${meta.pages}` : 'No pages'}</span>
              <button disabled={loading || page <= 1} aria-label="First page" onClick={() => updateParams({ page: 1 }, { resetPage: false })}><ChevronFirst size={15} /></button>
              <button disabled={loading || page <= 1} aria-label="Previous page" onClick={() => updateParams({ page: page - 1 }, { resetPage: false })}><ChevronLeft size={15} /> Previous</button>
              {visiblePages.map((number) => <button key={number} aria-label={`Page ${number}`} aria-current={page === number ? 'page' : undefined}
                className={page === number ? 'page-active' : ''} disabled={loading}
                onClick={() => updateParams({ page: number }, { resetPage: false })}>{number}</button>)}
              <button disabled={loading || meta.pages === 0 || page >= meta.pages} aria-label="Next page"
                onClick={() => updateParams({ page: page + 1 }, { resetPage: false })}>Next <ChevronRight size={15} /></button>
              <button disabled={loading || meta.pages === 0 || page >= meta.pages} aria-label="Last page"
                onClick={() => updateParams({ page: meta.pages }, { resetPage: false })}><ChevronLast size={15} /></button>
            </div>
          </div>
        </div>
      </section>
      {deleteTarget && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
        if (!deleting && event.target === event.currentTarget) setDeleteTarget(null)
      }}>
        <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <span className="confirm-icon"><Trash2 size={20} /></span>
          <h2 id="delete-title">Delete student?</h2>
          <p>This will permanently remove <strong>{deleteTarget.name}</strong> ({deleteTarget.id}) from your institution’s directory.</p>
          {deleteError && <div className="form-error" role="alert">{deleteError}</div>}
          <div className="modal-actions">
            <Button variant="secondary" disabled={deleting} onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" disabled={deleting} aria-busy={deleting} onClick={removeStudent}>
              {deleting ? <><LoaderCircle size={15} className="animate-spin" /> Deleting…</> : 'Delete student'}
            </Button>
          </div>
        </section>
      </div>}
    </>
  )
}
