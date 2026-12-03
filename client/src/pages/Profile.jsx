import { useEffect, useState } from 'react'
import { Check, LockKeyhole, Save, UserRound } from 'lucide-react'
import { Avatar, Button, PageHeader, TextField } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import { getApiErrorMessage } from '../lib/apiErrors.js'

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
      <PageHeader
        eyebrow="Account"
        title="Profile settings"
        description="Manage your personal information and institutional workspace details."
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <aside className="panel p-2 lg:col-span-3">
          <a href="#personal" className="flex h-10 items-center gap-2.5 rounded-lg bg-blue-50 px-3 text-sm font-semibold text-blue-700">
            <UserRound size={16} /> Personal information
          </a>
          <a href="#security" className="mt-1 flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950">
            <LockKeyhole size={16} /> Security
          </a>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          <section className="panel p-6" id="personal">
            <div className="border-b border-zinc-200 pb-4">
              <h2 className="font-display text-lg font-bold text-zinc-950">Personal information</h2>
              <p className="mt-0.5 text-sm text-zinc-500">Update your profile and institution details.</p>
            </div>

            <div className="flex items-center gap-4 border-b border-zinc-200 py-5">
              <Avatar name={profile.name} size="large" />
              <div>
                <p className="text-sm font-semibold text-zinc-950">{profile.name}</p>
                <p className="text-xs text-zinc-500">{profile.role} · {profile.institution}</p>
              </div>
            </div>

            <form className="pt-5" onSubmit={submit}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField label="Full name" name="name" autoComplete="name" minLength={2} maxLength={100} value={form.name} onChange={update} required />
                <TextField label="Email address" name="email" type="email" autoComplete="email" autoCapitalize="none" maxLength={254} value={form.email} onChange={update} required />
                <TextField label="Phone number" name="phone" type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={update} />
                <TextField label="Institution" name="institution" minLength={2} maxLength={120} value={form.institution} onChange={update} required />
              </div>

              {error && <div className="form-error mt-4" role="alert">{error}</div>}

              <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4">
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                  {saved && <><Check size={16} /> Changes saved</>}
                </span>
                <Button type="submit" disabled={saving} aria-busy={saving}>
                  <Save size={15} /> {saving ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            </form>
          </section>

          <section className="panel flex items-center justify-between gap-4 p-6" id="security">
            <div className="flex items-center gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600">
                <LockKeyhole size={18} />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-zinc-950">Session security</h2>
                <p className="text-sm text-zinc-500">Your session uses signed JWT tokens with automatic revocation on sign-out.</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  )
}
