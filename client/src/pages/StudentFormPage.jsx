import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, GraduationCap, LoaderCircle, UserRound } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import api from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { Button, PageHeader, SelectField, TextField } from '../components/ui.jsx'

function createInitialForm() {
  return {
    name: '',
    email: '',
    phone: '',
    gender: '',
    location: '',
    address: '',
    department: '',
    course: '',
    year: '',
    enrollmentDate: new Date().toISOString().slice(0, 10),
    status: 'Active',
  }
}

function toForm(student) {
  return {
    name: student.name || '',
    email: student.email || '',
    phone: student.phone || '',
    gender: student.gender || '',
    location: student.location || '',
    address: student.address || '',
    department: student.department || '',
    course: student.course || '',
    year: student.year || '',
    enrollmentDate: student.enrollmentDate || '',
    status: student.status || 'Active',
  }
}

export default function StudentFormPage() {
  const { studentId } = useParams()
  const navigate = useNavigate()
  const { setStudents, notify, profile, refreshDashboard } = useApp()
  const isEditing = Boolean(studentId)
  const [existing, setExisting] = useState(null)
  const [form, setForm] = useState(createInitialForm)
  const [loadingExisting, setLoadingExisting] = useState(isEditing)
  const [loadError, setLoadError] = useState('')
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!studentId) {
      setExisting(null)
      setForm(createInitialForm())
      setLoadingExisting(false)
      setLoadError('')
      setNotFound(false)
      return undefined
    }

    const controller = new AbortController()
    setLoadingExisting(true)
    setLoadError('')
    setNotFound(false)
    api.get(`/students/${studentId}`, { signal: controller.signal })
      .then(({ data: { data } }) => {
        setExisting(data)
        setForm(toForm(data))
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.response?.status === 404) setNotFound(true)
        else setLoadError(getApiErrorMessage(error))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingExisting(false)
      })
    return () => controller.abort()
  }, [studentId, reloadKey])

  function setField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setFormError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (saving) return
    setFormError('')
    setSaving(true)

    const studentPayload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      gender: form.gender.trim(),
      location: form.location.trim(),
      address: form.address.trim(),
      department: form.department.trim(),
      course: form.course.trim(),
      year: form.year.trim(),
      enrollmentDate: form.enrollmentDate,
      status: form.status,
    }

    try {
      const { data: { data: student } } = isEditing
        ? await api.put(`/students/${studentId}`, studentPayload)
        : await api.post('/students', studentPayload)

      setExisting(student)
      setStudents((current) => [
        student,
        ...current.filter((item) => item.id !== student.id),
      ].slice(0, 10))
      notify(isEditing
        ? `${student.name}’s student record was updated.`
        : `${student.name} was added to the student directory.`)
      refreshDashboard().catch(() => {
        notify('Student was saved, but dashboard statistics could not be refreshed.', 'error')
      })
      navigate(`/students/${student.id}`)
    } catch (error) {
      setFormError(getApiErrorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  if (loadingExisting) {
    return <section className="panel student-detail-loading" role="status"><LoaderCircle size={20} className="animate-spin" /> Loading student record…</section>
  }

  if (notFound) {
    return <section className="panel not-found-inline"><span className="not-found-code">404</span><h2>Student not found</h2><p>This student may have been removed from the directory.</p><Button variant="secondary" onClick={() => navigate('/students')}><ArrowLeft size={16} /> Back to students</Button></section>
  }

  if (loadError) {
    return <section className="panel not-found-inline"><h2>Student record unavailable</h2><p>{loadError}</p><div className="inline-action-row"><Button variant="secondary" onClick={() => setReloadKey((current) => current + 1)}>Try again</Button><Button variant="secondary" onClick={() => navigate('/students')}><ArrowLeft size={16} /> Back to students</Button></div></section>
  }

  return (
    <>
      <PageHeader eyebrow={isEditing ? 'Student record' : 'New record'} title={isEditing ? 'Edit student' : 'Add a student'}
        description={isEditing ? 'Update this student’s personal and academic information.' : 'Add a new student to your institution’s directory.'}
        backTo={isEditing ? `/students/${studentId}` : '/students'} />
      <form className="student-form-layout" onSubmit={submit}>
        <div className="form-main">
          {formError && <div className="form-error" role="alert">{formError}</div>}
          <section className="panel form-panel">
            <div className="form-section-heading"><span className="form-section-icon"><UserRound size={18} /></span><div><h2>Personal information</h2><p>Basic details to identify and contact this student.</p></div></div>
            <div className="form-grid">
              <TextField label="Full name" name="name" autoComplete="name" placeholder="e.g. Olivia Rhye" minLength={2} maxLength={100} value={form.name} onChange={setField} required />
              <TextField label="Email address" name="email" type="email" autoComplete="email" autoCapitalize="none" placeholder="student@school.edu" maxLength={254} value={form.email} onChange={setField} required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="+1 (415) 555-0100" maxLength={40} value={form.phone} onChange={setField} />
              <TextField label="Gender" name="gender" placeholder="Optional" maxLength={40} value={form.gender} onChange={setField} />
              <TextField label="City, State" name="location" placeholder="San Francisco, CA" maxLength={160} value={form.location} onChange={setField} />
              <label className="field field-span"><span className="field-label">Address</span><textarea className="text-input student-address-input" name="address" placeholder="Street address (optional)" maxLength={300} value={form.address} onChange={setField} /></label>
            </div>
          </section>
          <section className="panel form-panel">
            <div className="form-section-heading"><span className="form-section-icon form-section-blue"><GraduationCap size={18} /></span><div><h2>Academic information</h2><p>Choose the student’s program and enrollment details.</p></div></div>
            <div className="form-grid">
              <TextField label="Department" name="department" placeholder="e.g. Engineering" minLength={2} maxLength={100} value={form.department} onChange={setField} required />
              <TextField label="Course / program" name="course" placeholder="e.g. Computer Science" minLength={2} maxLength={120} value={form.course} onChange={setField} required />
              <TextField label="Academic year" name="year" placeholder="e.g. Year 2" maxLength={40} value={form.year} onChange={setField} />
              <TextField label="Enrollment date" name="enrollmentDate" type="date" value={form.enrollmentDate} onChange={setField} required />
              <SelectField label="Enrollment status" name="status" value={form.status} onChange={setField} options={['Active', 'Inactive', 'Pending'].map((item) => ({ value: item, label: item }))} />
            </div>
          </section>
        </div>
        <aside className="form-side">
          <section className="panel record-card">
            <h2>Record details</h2><p>A unique ID is assigned automatically.</p>
            <div className="record-id-row"><span>Student ID</span><strong>{existing?.id || 'Assigned on save'}</strong></div>
            <div className="record-id-row"><span>Institution</span><strong>{profile.institution}</strong></div>
          </section>
          <section className="form-tip"><span>✦</span><div><strong>Good to know</strong><p>Student details can be edited at any time. Changes are stored in MongoDB.</p></div></section>
          <div className="form-submit-actions">
            <Button type="button" variant="secondary" disabled={saving} onClick={() => navigate(isEditing ? `/students/${studentId}` : '/students')}>Cancel</Button>
            <Button type="submit" disabled={saving} aria-busy={saving}>
              {saving ? <><LoaderCircle size={16} className="animate-spin" /> Saving…</> : <><Check size={16} />{isEditing ? 'Save changes' : 'Add student'}</>}
            </Button>
          </div>
        </aside>
      </form>
    </>
  )
}
