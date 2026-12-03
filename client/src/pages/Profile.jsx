import { useEffect, useState } from 'react'
import { Check, LockKeyhole, Save, UserRound } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { Avatar, Button, PageHeader, TextField } from '../components/ui.jsx'

export default function Profile() {
  const { profile, updateProfile, notify } = useApp()
  const [form, setForm] = useState(profile)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setForm(profile)
  }, [profile])

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setSaved(false)
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      await updateProfile(form)
      setSaved(true)
      notify('Your profile settings have been saved.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader eyebrow="Preferences" title="Profile settings" description="Manage your personal information and account preferences." />
      <div className="settings-layout">
        <aside className="settings-nav panel">
          <a className="settings-nav-active" href="#personal"><UserRound size={17} /> Personal information</a>
          <a href="#security"><LockKeyhole size={17} /> Security</a>
        </aside>
        <div className="settings-content">
          <section className="panel profile-settings-card" id="personal">
            <div className="settings-section-head"><div><h2>Personal information</h2><p>Update your profile and contact details.</p></div></div>
            <div className="profile-picture-row"><Avatar name={profile.name} color="indigo" size="large" /><div><strong>Profile photo</strong><span>Your initials appear across your workspace.</span></div><span className="photo-caption">Preview</span></div>
            <form onSubmit={submit}>
              <div className="form-grid">
                <TextField label="Full name" name="name" autoComplete="name" minLength={2} maxLength={100} value={form.name} onChange={update} required />
                <TextField label="Email address" name="email" type="email" autoComplete="email" autoCapitalize="none" maxLength={254} value={form.email} onChange={update} required />
                <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={update} />
                <TextField label="Institution" name="institution" minLength={2} maxLength={120} value={form.institution} onChange={update} required />
              </div>
              {error && <div className="form-error" role="alert">{error}</div>}
              <div className="profile-save-row">
                <span>{saved && <><Check size={15} /> Changes saved</>}</span>
                <Button type="submit" disabled={saving} aria-busy={saving}>
                  <Save size={15} /> {saving ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            </form>
          </section>
          <section className="panel security-card" id="security">
            <span className="security-icon"><LockKeyhole size={18} /></span><div><h2>Account security</h2><p>Password management will be available when authentication is connected.</p></div><span className="coming-soon">Coming soon</span>
          </section>
        </div>
      </div>
    </>
  )
}
