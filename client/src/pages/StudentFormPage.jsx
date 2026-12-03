import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, GraduationCap, LoaderCircle, UserRound } from 'lucide-react'
import { Button, PageHeader, SelectField, TextField } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import api from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'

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

  if (loadError) {
    return (
      <section className="panel flex flex-col items-center py-14 text-center">
        <h2 className="font-display text-xl font-bold text-zinc-950">Student record unavailable</h2>
        <p className="mt-1 text-sm text-zinc-600">{loadError}</p>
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
        eyebrow={isEditing ? 'Edit record' : 'New record'}
        title={isEditing ? 'Edit student' : 'Add a student'}
        description={isEditing ? 'Update this student’s personal and academic details.' : 'Create a new student profile in your institution’s registry.'}
        backTo={isEditing ? `/students/${studentId}` : '/students'}
      />

      <form className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12" onSubmit={submit}>
        <div className="space-y-6 lg:col-span-8">
          {formError && <div className="form-error" role="alert">{formError}</div>}

          <section className="panel p-6">
            <div className="mb-5 flex items-center gap-3 border-b border-zinc-200 pb-4">
              <span className="grid h-10 w-10 place-items-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
                <UserRound size={18} />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-zinc-950">Personal information</h2>
                <p className="text-xs text-zinc-500">Basic details to identify and contact this student.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label="Full name" name="name" autoComplete="name" placeholder="e.g. Olivia Rhye" minLength={2} maxLength={100} value={form.name} onChange={setField} required />
              <TextField label="Email address" name="email" type="email" autoComplete="email" autoCapitalize="none" placeholder="student@institution.edu" maxLength={254} value={form.email} onChange={setField} required />
              <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="+1 (415) 555-0100" maxLength={40} value={form.phone} onChange={setField} />
              <TextField label="Gender" name="gender" placeholder="Optional" maxLength={40} value={form.gender} onChange={setField} />
              <TextField label="City, State" name="location" placeholder="San Francisco, CA" maxLength={160} value={form.location} onChange={setField} />
              <label className="field sm:col-span-2">
                <span className="field-label">Address</span>
                <textarea
                  className="text-input"
                  name="address"
                  placeholder="Street address (optional)"
                  maxLength={300}
                  value={form.address}
                  onChange={setField}
                />
              </label>
            </div>
          </section>

          <section className="panel p-6">
            <div className="mb-5 flex items-center gap-3 border-b border-zinc-200 pb-4">
              <span className="grid h-10 w-10 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700">
                <GraduationCap size={18} />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-zinc-950">Academic information</h2>
                <p className="text-xs text-zinc-500">Program, academic standing, and enrollment date.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label="Department" name="department" placeholder="e.g. Engineering" minLength={2} maxLength={100} value={form.department} onChange={setField} required />
              <TextField label="Course / program" name="course" placeholder="e.g. Computer Science" minLength={2} maxLength={120} value={form.course} onChange={setField} required />
              <TextField label="Academic year" name="year" placeholder="e.g. Year 2" maxLength={40} value={form.year} onChange={setField} />
              <TextField label="Enrollment date" name="enrollmentDate" type="date" value={form.enrollmentDate} onChange={setField} required />
              <SelectField
                label="Enrollment status"
                name="status"
                value={form.status}
                onChange={setField}
                options={['Active', 'Inactive', 'Pending'].map((item) => ({ value: item, label: item }))}
              />
            </div>
          </section>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <section className="panel p-6">
            <h2 className="font-display text-base font-bold text-zinc-950">Record summary</h2>
            <p className="mt-1 text-xs text-zinc-500">A unique institutional ID is assigned automatically.</p>

            <div className="mt-4 divide-y divide-zinc-200 border-t border-zinc-200">
              <div className="py-3">
                <p className="text-xs text-zinc-500">Student ID</p>
                <p className="mt-0.5 font-mono-tabular text-sm font-semibold text-zinc-950">
                  {existing?.id || 'Assigned on save'}
                </p>
              </div>
              <div className="py-3">
                <p className="text-xs text-zinc-500">Institution</p>
                <p className="mt-0.5 text-sm font-semibold text-zinc-950">{profile.institution}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row lg:flex-col">
              <Button type="submit" className="w-full" disabled={saving} aria-busy={saving}>
                {saving ? (
                  <><LoaderCircle size={16} className="animate-spin" /> Saving…</>
                ) : (
                  <><Check size={16} /> {isEditing ? 'Save changes' : 'Add student'}</>
                )}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={saving}
                onClick={() => navigate(isEditing ? `/students/${studentId}` : '/students')}
              >
                Cancel
              </Button>
            </div>
          </section>
        </aside>
      </form>
    </>
  )
}
