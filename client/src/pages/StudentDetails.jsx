import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, BookOpen, CalendarDays, GraduationCap, LoaderCircle, Mail,
  MapPin, Pencil, Phone, Trash2, UserRound,
} from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import api from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { Avatar, Button, PageHeader, SectionHeading, StatusBadge } from '../components/ui.jsx'

function formatStudentDate(value) {
  if (!value) return 'Not provided'
  const date = new Date(`${value}T12:00:00`)
  return Number.isNaN(date.getTime())
    ? 'Not provided'
    : date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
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
    return <section className="panel student-detail-loading" role="status"><LoaderCircle size={20} className="animate-spin" /> Loading student record…</section>
  }

  if (notFound) {
    return <section className="panel not-found-inline"><span className="not-found-code">404</span><h2>Student not found</h2><p>This student may have been removed from the directory.</p><Button variant="secondary" onClick={() => navigate('/students')}><ArrowLeft size={16} /> Back to students</Button></section>
  }

  if (loadError || !student) {
    return <section className="panel not-found-inline"><h2>Student record unavailable</h2><p>{loadError || 'The student record could not be loaded.'}</p><div className="inline-action-row"><Button variant="secondary" onClick={() => setReloadKey((current) => current + 1)}>Try again</Button><Button variant="secondary" onClick={() => navigate('/students')}><ArrowLeft size={16} /> Back to students</Button></div></section>
  }

  return (
    <>
      <PageHeader eyebrow="Student profile" title={student.name} description={`${student.id} · ${student.department}`}
        backTo="/students" actions={<><Button variant="secondary" onClick={() => { setDeleteError(''); setConfirmDelete(true) }}><Trash2 size={16} /> Delete</Button><Link to={`/students/${student.id}/edit`} className="button button-primary"><Pencil size={15} /> Edit student</Link></>} />
      <section className="panel profile-hero">
        <div className="profile-hero-main"><Avatar name={student.name} color="indigo" size="large" /><div><h2>{student.name}</h2><p>{student.email}</p><div className="profile-hero-tags"><StatusBadge status={student.status} />{student.year && <span className="soft-tag">{student.year}</span>}<span className="soft-tag">{student.course}</span></div></div></div>
        <div className="profile-hero-meta"><span>STUDENT ID</span><strong>{student.id}</strong></div>
      </section>
      <div className="details-grid">
        <section className="panel details-panel">
          <SectionHeading title="Personal information" description="Student identity and contact details" />
          <div className="details-list">
            <DetailItem icon={Mail} label="Email address" value={student.email} />
            <DetailItem icon={Phone} label="Phone number" value={student.phone || 'Not provided'} />
            <DetailItem icon={UserRound} label="Gender" value={student.gender || 'Not provided'} />
            <DetailItem icon={MapPin} label="Location" value={student.location || 'Not provided'} />
            <DetailItem icon={MapPin} label="Address" value={student.address || 'Not provided'} />
          </div>
        </section>
        <section className="panel details-panel">
          <SectionHeading title="Academic information" description="Current program and enrollment" />
          <div className="details-list">
            <DetailItem icon={GraduationCap} label="Department" value={student.department} />
            <DetailItem icon={BookOpen} label="Course / program" value={student.course} />
            <DetailItem icon={CalendarDays} label="Academic year" value={student.year || 'Not provided'} />
            <DetailItem icon={CalendarDays} label="Enrollment date" value={formatStudentDate(student.enrollmentDate)} />
            <div className="detail-item"><span className="detail-icon"><UserRound size={17} /></span><span><small>Enrollment status</small><StatusBadge status={student.status} /></span></div>
          </div>
        </section>
      </div>
      <section className="panel profile-note"><span className="profile-note-mark">i</span><div><strong>Student record</strong><p>This record is managed by the EduManage API and stored in MongoDB.</p></div></section>
      {confirmDelete && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
        if (!deleting && event.target === event.currentTarget) setConfirmDelete(false)
      }}>
        <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="student-delete-title">
          <span className="confirm-icon"><Trash2 size={20} /></span>
          <h2 id="student-delete-title">Delete student?</h2>
          <p>This will permanently remove <strong>{student.name}</strong> ({student.id}) from your institution’s directory.</p>
          {deleteError && <div className="form-error" role="alert">{deleteError}</div>}
          <div className="modal-actions">
            <Button variant="secondary" disabled={deleting} onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="danger" disabled={deleting} aria-busy={deleting} onClick={removeStudent}>
              {deleting ? <><LoaderCircle size={15} className="animate-spin" /> Deleting…</> : 'Delete student'}
            </Button>
          </div>
        </section>
      </div>}
    </>
  )
}

function DetailItem({ icon: Icon, label, value }) {
  return <div className="detail-item"><span className="detail-icon"><Icon size={17} /></span><span><small>{label}</small><strong>{value}</strong></span></div>
}
