import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, BookOpen, CalendarDays, GraduationCap, LoaderCircle, Mail,
  MapPin, Pencil, Phone, Trash2, UserRound,
} from 'lucide-react'
import { Avatar, Button, PageHeader, SectionHeading, StatusBadge } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import api from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'

function formatStudentDate(value) {
  if (!value) return 'Not provided'
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? 'Not provided'
    : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

function DetailItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3.5 py-3.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600">
        <Icon size={17} />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-zinc-500">{label}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-zinc-950">{value}</p>
      </div>
    </div>
  )
}

export default function StudentDetails() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const { setStudents, notify, refreshDashboard } = useApp()
  const [student, setStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setStudent(null)
    setNotFound(false)
    setLoadError('')
    api.get(`/students/${studentId}`, { signal: controller.signal })
      .then(({ data: { data } }) => setStudent(data))
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.response?.status === 404) setNotFound(true)
        else setLoadError(getApiErrorMessage(error))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [studentId, reloadKey])

  async function removeStudent() {
    if (!student || deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      await api.delete(`/students/${student.id}`)
      setStudents((current) => current.filter((item) => item.id !== student.id))
      setConfirmDelete(false)
      notify(`${student.name} was removed from the student directory.`)
      refreshDashboard().catch(() => {
        notify('Student was deleted, but dashboard statistics could not be refreshed.', 'error')
      })
      navigate('/students')
    } catch (error) {
      setDeleteError(getApiErrorMessage(error))
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <section className="panel flex items-center justify-center gap-2.5 py-16 text-sm text-zinc-500" role="status">
        <LoaderCircle size={20} className="animate-spin text-blue-600" /> Loading student record…
      </section>
    )
  }

  if (notFound) {
    return (
      <section className="panel flex flex-col items-center py-14 text-center">
        <span className="font-mono-tabular text-4xl font-bold text-blue-600">404</span>
        <h2 className="mt-2 font-display text-xl font-bold text-zinc-950">Student not found</h2>
        <p className="mt-1 text-sm text-zinc-600">This student may have been removed from the directory.</p>
        <div className="mt-6">
          <Button variant="secondary" onClick={() => navigate('/students')}>
            <ArrowLeft size={16} /> Back to students
          </Button>
        </div>
      </section>
    )
  }

  if (loadError || !student) {
    return (
      <section className="panel flex flex-col items-center py-14 text-center">
        <h2 className="font-display text-xl font-bold text-zinc-950">Student record unavailable</h2>
        <p className="mt-1 text-sm text-zinc-600">{loadError || 'The student record could not be loaded.'}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setReloadKey((current) => current + 1)}>Try again</Button>
          <Button variant="secondary" onClick={() => navigate('/students')}>
            <ArrowLeft size={16} /> Back to students
          </Button>
        </div>
      </section>
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="Student profile"
        title={student.name}
        description={`${student.id} · ${student.department}`}
        backTo="/students"
        actions={
          <>
            <Button variant="secondary" onClick={() => { setDeleteError(''); setConfirmDelete(true) }}>
              <Trash2 size={16} /> Delete
            </Button>
            <Link to={`/students/${student.id}/edit`} className="btn btn-primary">
              <Pencil size={15} /> Edit student
            </Link>
          </>
        }
      />

      <section className="panel mb-6 flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <Avatar name={student.name} size="large" />
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-zinc-950">{student.name}</h2>
            <p className="mt-0.5 text-sm text-zinc-600">{student.email}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-600">
              <StatusBadge status={student.status} />
              {student.year && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-zinc-700">{student.year}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-medium text-zinc-700">{student.course}</span>
            </div>
          </div>
        </div>

        <div className="border-t border-zinc-200 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <p className="text-xs font-medium text-zinc-500">Student ID</p>
          <p className="mt-1 font-mono-tabular text-lg font-semibold text-zinc-950">{student.id}</p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <SectionHeading title="Personal information" description="Identity and contact details" />
          <div className="divide-y divide-zinc-200">
            <DetailItem icon={Mail} label="Email address" value={student.email} />
            <DetailItem icon={Phone} label="Phone number" value={student.phone || 'Not provided'} />
            <DetailItem icon={UserRound} label="Gender" value={student.gender || 'Not provided'} />
            <DetailItem icon={MapPin} label="Location" value={student.location || 'Not provided'} />
            <DetailItem icon={MapPin} label="Address" value={student.address || 'Not provided'} />
          </div>
        </section>

        <section className="panel p-6">
          <SectionHeading title="Academic information" description="Current program and enrollment standing" />
          <div className="divide-y divide-zinc-200">
            <DetailItem icon={GraduationCap} label="Department" value={student.department} />
            <DetailItem icon={BookOpen} label="Course / program" value={student.course} />
            <DetailItem icon={CalendarDays} label="Academic year" value={student.year || 'Not provided'} />
            <DetailItem icon={CalendarDays} label="Enrollment date" value={formatStudentDate(student.enrollmentDate)} />
            <div className="flex items-start gap-3.5 py-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600">
                <UserRound size={17} />
              </span>
              <div>
                <p className="text-xs font-medium text-zinc-500">Enrollment status</p>
                <div className="mt-1"><StatusBadge status={student.status} /></div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {confirmDelete && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (!deleting && event.target === event.currentTarget) setConfirmDelete(false)
          }}
        >
          <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="student-delete-title">
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={20} />
            </div>
            <h2 id="student-delete-title" className="font-display text-lg font-bold text-zinc-950">Delete student?</h2>
            <p className="mt-2 text-sm text-zinc-600">
              This will permanently remove <strong className="text-zinc-950">{student.name}</strong> ({student.id}) from your institution’s directory.
            </p>
            {deleteError && <div className="form-error mt-4" role="alert">{deleteError}</div>}
            <div className="mt-6 flex justify-end gap-3">
              <Button variant="secondary" disabled={deleting} onClick={() => setConfirmDelete(false)}>Cancel</Button>
              <Button variant="danger" disabled={deleting} aria-busy={deleting} onClick={removeStudent}>
                {deleting ? <><LoaderCircle size={15} className="animate-spin" /> Deleting…</> : 'Delete student'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
