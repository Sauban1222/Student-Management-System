import { useMemo, useState } from 'react'
import { Check, Copy, Mail, Plus, Search, ShieldCheck, Trash2, Users as UsersIcon } from 'lucide-react'
import { Avatar, Button, EmptyState, PageHeader, SelectField, StatusBadge, TextField } from '../components/ui.jsx'
import { useApp } from '../context/AppContext.jsx'
import api from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'

export default function Users() {
  const { users, setUsers, notify, profile, refreshUsers } = useApp()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('All roles')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [lastInvitation, setLastInvitation] = useState(null)
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', role: 'Faculty' })

  const filtered = useMemo(() => users.filter((user) => {
    const matchesText = `${user.name} ${user.email}`.toLowerCase().includes(query.toLowerCase())
    return matchesText && (role === 'All roles' || user.role === role)
  }), [users, query, role])

  async function invite(event) {
    event.preventDefault()
    try {
      const { data: { data } } = await api.post('/users/invite', {
        name: form.name,
        email: form.email,
        role: form.role,
      })
      await refreshUsers()
      setInviteOpen(false)
      setForm({ name: '', email: '', role: 'Faculty' })
      setLastInvitation({ email: data.user.email, url: data.invitationUrl })
      setCopied(false)
      notify(`Invitation created for ${data.user.email}.`)
    } catch (requestError) {
      notify(getApiErrorMessage(requestError), 'error')
    }
  }

  async function confirmRemove() {
    if (!deleteTarget) return
    const target = deleteTarget
    try {
      await api.delete(`/users/${target.id}`)
      await refreshUsers()
      setUsers((current) => current.filter((item) => item.id !== target.id))
      setDeleteTarget(null)
      notify(`${target.name} was removed from your team.`)
    } catch (requestError) {
      setDeleteTarget(null)
      notify(getApiErrorMessage(requestError), 'error')
    }
  }

  async function copyInvitationLink() {
    if (!lastInvitation?.url) return
    try {
      await navigator.clipboard.writeText(lastInvitation.url)
      setCopied(true)
      notify('Invitation link copied to clipboard.')
    } catch {
      notify('Copy the invitation link manually from the banner.', 'error')
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Administration"
        title="Team members"
        description="Manage staff access, roles, and invitations across your institution."
        actions={<Button onClick={() => setInviteOpen(true)}><Plus size={16} /> Invite a member</Button>}
      />

      {lastInvitation && (
        <div className="panel mb-6 flex flex-col justify-between gap-4 border-blue-200 bg-blue-50/70 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-zinc-950">
              Invitation ready for {lastInvitation.email}
            </p>
            <p className="mt-0.5 truncate font-mono-tabular text-xs text-blue-700">
              {lastInvitation.url}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={copyInvitationLink}>
              {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy link</>}
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setLastInvitation(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4 text-sm text-zinc-600">
        <div className="flex items-center gap-2">
          <UsersIcon size={16} className="text-blue-600" />
          <span><strong className="font-mono-tabular text-zinc-950">{users.length}</strong> team members</span>
          <span aria-hidden="true">·</span>
          <span><strong className="font-mono-tabular text-emerald-700">{users.filter((user) => user.status === 'Active').length}</strong> active</span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
          <ShieldCheck size={15} className="text-blue-600" /> Role-based access control
        </span>
      </div>

      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-zinc-200 bg-zinc-50/60 px-6 py-4 sm:flex-row sm:items-end sm:justify-between">
          <label className="field flex-1 sm:max-w-sm">
            <span className="field-label">Search team</span>
            <div className="group relative flex items-center">
              <Search size={16} className="pointer-events-none absolute left-3.5 text-zinc-400 transition-colors group-focus-within:text-blue-600" />
              <input
                className="text-input pl-10"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by name or email…"
                aria-label="Search team members"
              />
            </div>
          </label>

          <SelectField
            label="Role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            aria-label="Filter by role"
            className="sm:w-48"
            options={['All roles', 'Administrator', 'Registrar', 'Faculty'].map((item) => ({ value: item, label: item }))}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Role</th>
                <th>Status</th>
                <th>Activity</th>
                <th className="text-right" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {filtered.length ? (
                filtered.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar name={user.name} tone={user.role === 'Administrator' ? 'blue' : 'slate'} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-zinc-950">{user.name}</p>
                          <p className="truncate text-xs text-zinc-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${
                        user.role === 'Administrator' ? 'text-blue-700' : 'text-zinc-700'
                      }`}>
                        {user.role === 'Administrator' && <ShieldCheck size={15} className="text-blue-600" />}
                        {user.role}
                      </span>
                    </td>
                    <td><StatusBadge status={user.status} /></td>
                    <td className="text-xs text-zinc-500">{user.lastActive}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(user)}
                        aria-label={`Remove ${user.name}`}
                        title="Remove member"
                        className="inline-grid h-9 w-9 place-items-center rounded-lg text-zinc-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      icon={Search}
                      title="No team members found"
                      description="Try another search or invite a new member."
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-zinc-200 bg-zinc-50/60 px-6 py-3.5 text-xs text-zinc-600">
          <span>
            Showing <strong className="font-mono-tabular text-zinc-950">{filtered.length}</strong> of{' '}
            <strong className="font-mono-tabular text-zinc-950">{users.length}</strong> team members
          </span>
          <span className="hidden text-zinc-500 sm:inline">Only administrators can manage team access.</span>
        </div>
      </section>

      {inviteOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setInviteOpen(false) }}
        >
          <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="invite-title">
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl border border-blue-200 bg-blue-50 text-blue-600">
              <Mail size={20} />
            </div>
            <h2 id="invite-title" className="font-display text-lg font-bold text-zinc-950">Invite a team member</h2>
            <p className="mt-1.5 text-sm text-zinc-600">
              Generate an invitation link for {profile.institution}.
            </p>
            <form onSubmit={invite} className="mt-5 space-y-4">
              <TextField
                label="Full name"
                autoComplete="name"
                placeholder="e.g. Jamie Chen"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
              />
              <TextField
                label="Work email"
                type="email"
                autoComplete="email"
                placeholder="name@institution.edu"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                required
              />
              <SelectField
                label="Workspace role"
                value={form.role}
                onChange={(event) => setForm({ ...form, role: event.target.value })}
                options={['Registrar', 'Faculty'].map((item) => ({ value: item, label: item }))}
              />
              <div className="flex justify-end gap-3 pt-2">
                <Button type="button" variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</Button>
                <Button type="submit"><Mail size={15} /> Create invite</Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div
          className="modal-backdrop"
          role="presentation"
          onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null) }}
        >
          <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="remove-user-title">
            <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600">
              <Trash2 size={20} />
            </div>
            <h2 id="remove-user-title" className="font-display text-lg font-bold text-zinc-950">Remove team member?</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Remove <strong className="text-zinc-950">{deleteTarget.name}</strong> from your team?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button type="button" variant="danger" onClick={confirmRemove}>Remove member</Button>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
