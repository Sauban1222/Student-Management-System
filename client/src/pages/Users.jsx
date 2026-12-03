import { useMemo, useState } from 'react'
import { Mail, Plus, Search, ShieldCheck, Trash2, Users as UsersIcon } from 'lucide-react'
import { useApp } from '../context/AppContext.jsx'
import api from '../lib/api.js'
import { getApiErrorMessage } from '../lib/apiErrors.js'
import { Avatar, Button, EmptyState, PageHeader, SelectField, StatusBadge, TextField } from '../components/ui.jsx'

export default function Users() {
  const { users, setUsers, notify, profile, refreshUsers } = useApp()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('All roles')
  const [inviteOpen, setInviteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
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
      notify(`${data.user.email} was invited. Share the secure invitation link from the API response.`)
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

  return (
    <>
      <PageHeader eyebrow="Workspace" title="Team members" description="Manage staff access and invitations across your institution."
        actions={<Button onClick={() => setInviteOpen(true)}><Plus size={16} /> Invite a member</Button>} />
      <div className="team-summary">
        <div className="team-summary-icon"><UsersIcon size={19} /></div><div><strong>{users.length} team members</strong><span>Staff who have access to your workspace</span></div>
        <span className="team-summary-roles"><ShieldCheck size={15} /> Role-based access</span>
      </div>
      <section className="panel user-list-panel">
        <div className="directory-heading">
          <div className="directory-title"><span className="directory-icon"><UsersIcon size={18} /></span><div><h2>All members</h2><p>Invite and manage your team</p></div></div>
          <span className="user-active-count"><span />{users.filter((user) => user.status === 'Active').length} active</span>
        </div>
        <div className="table-toolbar">
          <label className="search-field directory-search"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search team members..." aria-label="Search team members" /></label>
          <SelectField value={role} onChange={(event) => setRole(event.target.value)} aria-label="Filter by role" options={['All roles', 'Administrator', 'Registrar', 'Faculty'].map((item) => ({ value: item, label: item }))} />
        </div>
        <div className="table-scroll"><table className="data-table users-table">
          <thead><tr><th>Member</th><th>Role</th><th>Status</th><th>Last active</th><th aria-label="Actions" /></tr></thead>
          <tbody>{filtered.length ? filtered.map((user) => <tr key={user.id}>
            <td><div className="student-cell"><Avatar name={user.name} color={user.color} /><span><strong>{user.name}</strong><small>{user.email}</small></span></div></td>
            <td><span className={`role-label ${user.role === 'Administrator' ? 'role-admin' : ''}`}>{user.role === 'Administrator' && <ShieldCheck size={14} />}{user.role}</span></td>
            <td><StatusBadge status={user.status} /></td>
            <td className="date-cell">{user.lastActive}</td>
            <td><button className="row-action row-action-danger" onClick={() => setDeleteTarget(user)} aria-label={`Remove ${user.name}`} title="Remove member"><Trash2 size={15} /></button></td>
          </tr>) : <tr><td colSpan="5"><EmptyState icon={Search} title="No team members found" description="Try another search or invite a new member." /></td></tr>}</tbody>
        </table></div>
        <div className="table-footer"><span>Showing <strong>{filtered.length}</strong> of <strong>{users.length}</strong> team members</span><span className="team-footer-note">Team records are managed by the EduManage API.</span></div>
      </section>
      <section className="access-note"><ShieldCheck size={17} /><p><strong>Keep your workspace secure.</strong> Only invite people who need access to student records. You can remove a team member’s access at any time.</p></section>
      {inviteOpen && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInviteOpen(false) }}>
        <section className="confirm-modal invite-modal" role="dialog" aria-modal="true" aria-labelledby="invite-title">
          <span className="confirm-icon confirm-icon-blue"><Mail size={20} /></span><h2 id="invite-title">Invite a team member</h2><p>They’ll receive an invitation to join your {profile.institution} workspace.</p>
          <form onSubmit={invite} className="invite-form">
            <TextField label="Full name" autoComplete="name" placeholder="e.g. Jamie Chen" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
            <TextField label="Work email" type="email" autoComplete="email" placeholder="name@northstar.edu" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
            <SelectField label="Workspace role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })} options={['Registrar', 'Faculty'].map((item) => ({ value: item, label: item }))} />
            <div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setInviteOpen(false)}>Cancel</Button><Button type="submit"><Mail size={15} /> Send invitation</Button></div>
          </form>
        </section>
      </div>}
      {deleteTarget && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeleteTarget(null) }}>
        <section className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="remove-user-title">
          <span className="confirm-icon"><Trash2 size={20} /></span>
          <h2 id="remove-user-title">Remove team member?</h2>
          <p>Remove <strong>{deleteTarget.name}</strong> from your team?</p>
          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button type="button" variant="danger" onClick={confirmRemove}>Remove member</Button>
          </div>
        </section>
      </div>}
    </>
  )
}
