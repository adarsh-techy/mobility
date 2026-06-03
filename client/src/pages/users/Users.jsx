import { useEffect, useState } from 'react'
import axios from 'axios'

const ROLES = ['Staff', 'Manager', 'Driver', 'Admin', 'Super Admin']

const ROLE_STYLE = {
  'super admin': 'bg-red-50 text-red-700 border border-red-200',
  'admin':       'bg-orange-50 text-orange-700 border border-orange-200',
  'staff':       'bg-blue-50 text-blue-700 border border-blue-200',
  'manager':     'bg-purple-50 text-purple-700 border border-purple-200',
  'driver':      'bg-teal-50 text-teal-700 border border-teal-200',
}
const roleStyle = r => ROLE_STYLE[r?.toLowerCase()] || 'bg-gray-100 text-gray-600 border border-gray-200'

const statusStyle = s =>
  s === 'available' ? 'bg-emerald-100 text-emerald-700' :
  s === 'booked'    ? 'bg-indigo-100 text-indigo-700' :
  s === 'blocked'   ? 'bg-rose-100 text-rose-600' : 'bg-gray-100 text-gray-500'

// ─── Icons ───────────────────────────────────────────────────────────────────
const PencilIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.5-6.5a2 2 0 012.828 2.828L11.828 15.83a4 4 0 01-1.897 1.057l-2.796.699.699-2.796A4 4 0 019 13z" />
  </svg>
)
const LockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
  </svg>
)
const UnlockIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
  </svg>
)
const TrashIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
)

// ─── Helpers ─────────────────────────────────────────────────────────────────
function getCurrentUserId() {
  try {
    const token = localStorage.getItem('token')
    if (!token) return null
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.id || payload.userId || null
  } catch { return null }
}

// ─── Create User Modal ────────────────────────────────────────────────────────
function CreateModal({ onClose, onCreated }) {
  const callerRole = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}').role } catch { return '' } })()
  const availableRoles = callerRole === 'Super Admin' ? ROLES : ROLES.filter(r => !['Super Admin', 'Admin'].includes(r))
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Staff' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await axios.post('/api/users', form)
      onCreated(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
          <h3 className="font-bold text-[#1a3a6b] text-base">Create New User</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Full Name</label>
            <input type="text" required value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Arjun Nair"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Email Address</label>
            <input type="email" required value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="e.g. arjun@qnl.com"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Password</label>
            <input type="password" required value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="Set initial password"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Role</label>
            <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b] bg-white">
              {availableRoles.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <p className="text-[10px] text-gray-400 mt-1.5">
              {form.role === 'Manager' && 'Manager can verify bookings, view escalations, and manage staff activity.'}
              {form.role === 'Driver' && 'Driver can access the Driver Portal for yard pickups and deliveries.'}
              {form.role === 'Staff' && 'Staff can verify bookings and manage day-to-day order operations.'}
              {form.role === 'Admin' && 'Admin has full access except user management.'}
              {form.role === 'Super Admin' && 'Super Admin has complete system access including user management.'}
            </p>
          </div>
          {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2 rounded-lg bg-[#1a3a6b] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity">
              {saving ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────
function EditModal({ user, onClose, onSaved }) {
  const [form, setForm] = useState({ name: user.name, email: user.email, role: user.role })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async e => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await axios.put(`/api/users/${user.id}`, form)
      onSaved(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update user')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100">
          <h3 className="font-bold text-[#1a3a6b] text-base">Edit User</h3>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Full Name</label>
            <input
              type="text" required value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Email Address</label>
            <input
              type="email" required value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Role</label>
            <select
              value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b] bg-white"
            >
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              {!ROLES.includes(form.role) && (
                <option value={form.role}>{form.role} (current)</option>
              )}
            </select>
          </div>
          {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2 rounded-lg bg-[#1a3a6b] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition-opacity">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────
function DeleteModal({ user, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    setDeleting(true)
    setError('')
    try {
      await axios.delete(`/api/users/${user.id}`)
      onDeleted(user.id)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete user')
      setDeleting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0 text-red-500">
            <TrashIcon />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 text-sm">Delete User</h3>
            <p className="text-xs text-gray-400 mt-0.5">This action cannot be undone</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 mb-5">
          Are you sure you want to delete <span className="font-semibold text-gray-900">{user.name}</span>?
          All associated data will be permanently removed.
        </p>
        {error && <p className="text-xs text-red-500 font-medium mb-3">{error}</p>}
        <div className="flex gap-3">
          <button onClick={onClose}
            className="flex-1 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button onClick={handleDelete} disabled={deleting}
            className="flex-1 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 transition-colors">
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Users() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [editUser, setEditUser] = useState(null)
  const [deleteUser, setDeleteUser] = useState(null)
  const [blockingId, setBlockingId] = useState(null)
  const [showCreate, setShowCreate] = useState(false)
  const currentUserId = getCurrentUserId()
  const currentUserRole = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}').role } catch { return '' } })()
  const canAct = ['Super Admin', 'Admin'].includes(currentUserRole)

  useEffect(() => {
    axios.get('/api/users')
      .then(res => setUsers(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const VISIBLE_ROLES = ['user', 'driver']

  const filtered = users.filter(u =>
    VISIBLE_ROLES.includes(u.role?.toLowerCase()) && (
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.role?.toLowerCase().includes(search.toLowerCase())
    )
  )

  const handleSaved = updated => {
    setUsers(prev => prev.map(u => u.id === updated.id ? { ...u, ...updated } : u))
    setEditUser(null)
  }

  const handleDeleted = id => {
    setUsers(prev => prev.filter(u => u.id !== id))
    setDeleteUser(null)
  }

  const handleBlock = async user => {
    setBlockingId(user.id)
    try {
      const res = await axios.patch(`/api/users/${user.id}/block`)
      setUsers(prev => prev.map(u => u.id === res.data.id ? { ...u, is_blocked: res.data.is_blocked } : u))
    } catch (err) {
      console.error('Block toggle failed:', err.response?.data?.error)
    } finally {
      setBlockingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {showCreate && (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onCreated={u => { setUsers(prev => [u, ...prev]); setShowCreate(false) }}
        />
      )}
      {editUser   && <EditModal   user={editUser}   onClose={() => setEditUser(null)}   onSaved={handleSaved}   />}
      {deleteUser && <DeleteModal user={deleteUser} onClose={() => setDeleteUser(null)} onDeleted={handleDeleted} />}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-[28px] font-bold text-[#1a3a6b]">User Management</h2>
          <p className="text-sm text-gray-500 font-medium">Manage team access, roles, and inventory contributions.</p>
        </div>
        <div className="flex items-center gap-3">
          {!loading && (
            <span className="px-4 py-1.5 bg-[#e6f0fa] text-[#1a3a6b] rounded-full text-xs font-bold shadow-sm">
              {filtered.length} Members
            </span>
          )}
          {canAct && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-2 px-4 py-2 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add User
          </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-gray-100 p-3.5 shadow-sm">
        <div className="relative max-w-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input type="text" placeholder="Search by name, email or role..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
        </div>
      </div>

      {/* User List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center shadow-sm">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent mb-3" />
          <p className="text-sm text-gray-500">Loading team accounts...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-16 text-center shadow-sm">
          <p className="font-semibold text-gray-600">No users found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(u => {
            const vehicles = u.vehicles || []
            const count = parseInt(u.vehicle_count || 0)
            const isExpanded = expandedId === u.id
            const isSelf = u.id === currentUserId
            const isBlocking = blockingId === u.id
            const ADMIN_ONLY_ROLES = ['Super Admin', 'Admin']
            const canEdit = canAct && (currentUserRole === 'Super Admin' || !ADMIN_ONLY_ROLES.includes(u.role))

            return (
              <div key={u.id} className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 ${u.is_blocked ? 'border-red-100 opacity-80' : 'border-gray-100'}`}>
                {/* User Row */}
                <div className="flex items-center gap-4 p-5">
                  {/* Avatar */}
                  <div className={`w-11 h-11 rounded-xl text-white flex items-center justify-center font-bold text-base shrink-0 shadow-sm ${u.is_blocked ? 'bg-gray-400' : 'bg-[#1a3a6b]'}`}>
                    {u.name?.[0]?.toUpperCase() || 'U'}
                  </div>

                  {/* Name + Email */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 text-sm truncate">{u.name}</h4>
                    <p className="text-xs text-gray-400 font-medium truncate">{u.email}</p>
                  </div>

                  {/* Role Badge */}
                  <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider shrink-0 ${roleStyle(u.role)}`}>
                    {u.role}
                  </span>

                  {/* Joined */}
                  <div className="hidden md:flex items-center gap-1.5 text-xs text-gray-400 font-medium shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Joined {new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>

                  {/* Status Badge */}
                  <span className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold tracking-wider shrink-0 ${
                    u.is_blocked
                      ? 'bg-red-50 text-red-600 border border-red-100'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${u.is_blocked ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'}`} />
                    {u.is_blocked ? 'Blocked' : 'Active'}
                  </span>

                  {/* Inventory Toggle */}
                  {count > 0 ? (
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : u.id)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-[#e6f0fa] hover:bg-[#d0e5f7] text-[#1a3a6b] rounded-lg text-[11px] font-bold transition-colors shrink-0"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                      {count} vehicle{count !== 1 ? 's' : ''}
                      <svg xmlns="http://www.w3.org/2000/svg" className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  ) : (
                    <span className="text-[11px] text-gray-300 font-medium shrink-0">No vehicles</span>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0 ml-1 border-l border-gray-100 pl-3">
                    {canEdit && (
                      <button
                        onClick={() => setEditUser(u)}
                        title="Edit user"
                        className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-[#1a3a6b] hover:text-[#1a3a6b] hover:bg-[#e6f0fa] transition-colors"
                      >
                        <PencilIcon />
                      </button>
                    )}

                    {!isSelf && canEdit && (
                      <button
                        onClick={() => handleBlock(u)}
                        disabled={isBlocking}
                        title={u.is_blocked ? 'Unblock user' : 'Block user'}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg border transition-colors disabled:opacity-50 ${
                          u.is_blocked
                            ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                            : 'border-amber-200 text-amber-500 hover:bg-amber-50'
                        }`}
                      >
                        {u.is_blocked ? <UnlockIcon /> : <LockIcon />}
                      </button>
                    )}

                    {!isSelf && canEdit && (
                      <button
                        onClick={() => setDeleteUser(u)}
                        title="Delete user"
                        className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <TrashIcon />
                      </button>
                    )}

                    {!canEdit && !isSelf && (
                      <span className="text-[10px] text-gray-300 font-medium">view only</span>
                    )}
                  </div>
                </div>

                {/* Expanded Vehicle Grid */}
                {isExpanded && vehicles.length > 0 && (
                  <div className="border-t border-gray-50 px-5 pb-5 pt-4">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Vehicles Added to Inventory</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {vehicles.map(v => (
                        <div key={v.id} className="rounded-xl border border-gray-100 overflow-hidden bg-gray-50 hover:shadow-sm transition-shadow">
                          <div className="relative w-full bg-gray-200" style={{ paddingBottom: '56%' }}>
                            {v.image_url ? (
                              <img src={v.image_url} alt={v.model}
                                className="absolute inset-0 w-full h-full object-cover" />
                            ) : (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
                                </svg>
                              </div>
                            )}
                          </div>
                          <div className="p-2.5">
                            <p className="text-[11px] font-bold text-gray-800 truncate">{v.model}</p>
                            <p className="text-[10px] text-gray-400 truncate mt-0.5">{v.registration_number || 'No Reg'}</p>
                            <span className={`mt-1.5 inline-flex px-2 py-0.5 rounded text-[9px] font-bold uppercase ${statusStyle(v.status)}`}>
                              {v.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
