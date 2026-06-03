import { useEffect, useState } from 'react'
import axios from 'axios'

const ASSIGNABLE_ROLES = ['Super Admin', 'Admin', 'Manager', 'Staff', 'Driver', 'user']

const ROLE_STYLE = {
  'super admin': 'bg-red-50 text-red-700 border border-red-200',
  'admin':       'bg-orange-50 text-orange-700 border border-orange-200',
  'staff':       'bg-blue-50 text-blue-700 border border-blue-200',
  'manager':     'bg-purple-50 text-purple-700 border border-purple-200',
  'driver':      'bg-teal-50 text-teal-700 border border-teal-200',
}
const roleStyle = r => ROLE_STYLE[r?.toLowerCase()] || 'bg-gray-100 text-gray-600 border border-gray-200'

function getCurrentUserId() {
  try {
    const token = localStorage.getItem('token')
    if (!token) return null
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.id || payload.userId || null
  } catch { return null }
}

const EDIT_BLANK = { name: '', email: '', role: '' }

export default function RoleManagement() {
  const [users, setUsers]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [pendingRoles, setPendingRoles] = useState({})
  const [saving, setSaving]         = useState({})
  const [saved, setSaved]           = useState({})
  const [roleErr, setRoleErr]       = useState({})
  const [blocking, setBlocking]     = useState({})
  const [deleting, setDeleting]     = useState({})

  // Edit modal
  const [editUser, setEditUser]     = useState(null)
  const [editForm, setEditForm]     = useState(EDIT_BLANK)
  const [editSaving, setEditSaving] = useState(false)
  const [editErr, setEditErr]       = useState('')

  const currentUserId = getCurrentUserId()
  const callerRole = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}').role } catch { return '' } })()
  const isSuperAdmin = callerRole === 'Super Admin'
  const canAct = ['Super Admin', 'Admin'].includes(callerRole)

  useEffect(() => {
    axios.get('/api/users')
      .then(res => setUsers(res.data.filter(u => u.id !== currentUserId)))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filtered = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.role?.toLowerCase().includes(search.toLowerCase())
  )

  const pendingRole = u => pendingRoles[u.id] ?? u.role
  const isDirty     = u => pendingRoles[u.id] && pendingRoles[u.id] !== u.role

  /* ── Role change ── */
  const handleRoleChange = (userId, role) => {
    setPendingRoles(p => ({ ...p, [userId]: role }))
    setSaved(s => ({ ...s, [userId]: false }))
    setRoleErr(e => ({ ...e, [userId]: '' }))
  }

  const handleSave = async user => {
    const newRole = pendingRoles[user.id]
    if (!newRole || newRole === user.role) return
    setSaving(s => ({ ...s, [user.id]: true }))
    setRoleErr(e => ({ ...e, [user.id]: '' }))
    try {
      const res = await axios.patch(`/api/users/${user.id}/role`, { role: newRole })
      setUsers(prev => prev.map(u => u.id === res.data.id ? { ...u, role: res.data.role } : u))
      setPendingRoles(p => { const n = { ...p }; delete n[user.id]; return n })
      setSaved(s => ({ ...s, [user.id]: true }))
      setTimeout(() => setSaved(s => ({ ...s, [user.id]: false })), 2000)
    } catch (err) {
      setRoleErr(e => ({ ...e, [user.id]: err.response?.data?.error || 'Failed to update role' }))
    } finally {
      setSaving(s => ({ ...s, [user.id]: false }))
    }
  }

  /* ── Block / Unblock ── */
  const handleBlock = async user => {
    setBlocking(b => ({ ...b, [user.id]: true }))
    try {
      const res = await axios.patch(`/api/users/${user.id}/block`)
      setUsers(prev => prev.map(u => u.id === res.data.id ? { ...u, is_blocked: res.data.is_blocked } : u))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update block status')
    } finally {
      setBlocking(b => ({ ...b, [user.id]: false }))
    }
  }

  /* ── Delete ── */
  const handleDelete = async user => {
    if (!window.confirm(`Delete "${user.name}"? This cannot be undone.`)) return
    setDeleting(d => ({ ...d, [user.id]: true }))
    try {
      await axios.delete(`/api/users/${user.id}`)
      setUsers(prev => prev.filter(u => u.id !== user.id))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete user')
      setDeleting(d => ({ ...d, [user.id]: false }))
    }
  }

  /* ── Edit modal ── */
  const openEdit = user => {
    setEditUser(user)
    setEditForm({ name: user.name, email: user.email, role: user.role })
    setEditErr('')
  }

  const handleEditSave = async e => {
    e.preventDefault()
    if (!editForm.name.trim() || !editForm.email.trim() || !editForm.role.trim()) {
      setEditErr('All fields are required')
      return
    }
    setEditSaving(true)
    setEditErr('')
    try {
      const res = await axios.put(`/api/users/${editUser.id}`, editForm)
      setUsers(prev => prev.map(u => u.id === res.data.id ? { ...u, ...res.data } : u))
      setPendingRoles(p => { const n = { ...p }; delete n[editUser.id]; return n })
      setEditUser(null)
    } catch (err) {
      setEditErr(err.response?.data?.error || 'Failed to save changes')
    } finally {
      setEditSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-[28px] font-bold text-[#1a3a6b]">Role Management</h2>
          <p className="text-sm text-gray-500 font-medium">Assign roles and manage team member accounts.</p>
        </div>
        {!loading && (
          <span className="px-4 py-1.5 bg-[#e6f0fa] text-[#1a3a6b] rounded-full text-xs font-bold shadow-sm">
            {filtered.length} Members
          </span>
        )}
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-gray-100 p-3.5 shadow-sm">
        <div className="relative max-w-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input
            type="text" placeholder="Search by name, email or role..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center shadow-sm">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent mb-3" />
          <p className="text-sm text-gray-500">Loading members...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-16 text-center shadow-sm">
          <p className="font-semibold text-gray-500">No members found</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-3 bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            <span>Member</span>
            <span className="w-24 text-center">Status</span>
            <span className="w-36 text-center">Assign Role</span>
            <span className="w-16 text-center">Save</span>
            <span className="w-28 text-center">Actions</span>
          </div>

          {filtered.map((u, i) => {
            const role     = pendingRole(u)
            const dirty    = isDirty(u)
            const isSaving = saving[u.id]
            const isSaved  = saved[u.id]
            const err      = roleErr[u.id]
            const isBlocking = blocking[u.id]
            const isDeleting = deleting[u.id]

            return (
              <div
                key={u.id}
                className={`grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 items-center px-5 py-4 ${i !== filtered.length - 1 ? 'border-b border-gray-50' : ''} hover:bg-gray-50/60 transition-colors`}
              >
                {/* Member info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl text-white flex items-center justify-center font-bold text-sm shrink-0 ${u.is_blocked ? 'bg-gray-400' : 'bg-[#1a3a6b]'}`}>
                    {u.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-gray-900 truncate">{u.name}</p>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider border ${roleStyle(u.role)}`}>{u.role}</span>
                    </div>
                    <p className="text-xs text-gray-400 truncate">{u.email}</p>
                    {err && <p className="text-[10px] text-red-500 font-medium mt-0.5">{err}</p>}
                  </div>
                </div>

                {/* Status badge */}
                <div className="w-24 flex justify-center">
                  {u.is_blocked ? (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">Blocked</span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">Active</span>
                  )}
                </div>

                {/* Role dropdown */}
                <div className="w-36">
                  <select
                    value={role}
                    onChange={e => canAct && handleRoleChange(u.id, e.target.value)}
                    disabled={!canAct}
                    className={`w-full border rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none transition-colors bg-white ${
                      !canAct ? 'border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed' :
                      dirty ? 'border-[#1a3a6b] bg-blue-50/30' : 'border-gray-200'
                    }`}
                  >
                    {ASSIGNABLE_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                {/* Save button */}
                <div className="w-16 flex justify-center">
                  {isSaved ? (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                      Saved
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSave(u)}
                      disabled={!dirty || isSaving || !canAct}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                        dirty && canAct ? 'bg-[#1a3a6b] text-white hover:opacity-90' : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                      } disabled:opacity-60`}
                    >
                      {isSaving ? 'Saving…' : 'Save'}
                    </button>
                  )}
                </div>

                {/* Action buttons: Edit | Block | Delete */}
                <div className="w-28 flex items-center justify-center gap-1.5">
                  {/* Edit */}
                  <button
                    onClick={() => openEdit(u)}
                    disabled={!canAct}
                    title="Edit user"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1a3a6b] bg-[#e6f0fa] hover:bg-[#d0e4f7] disabled:opacity-30 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 012.828 2.828L11.828 15.828a2 2 0 01-1.414.586H9v-2a2 2 0 01.586-1.414z"/>
                    </svg>
                  </button>

                  {/* Block / Unblock */}
                  <button
                    onClick={() => handleBlock(u)}
                    disabled={!canAct || isBlocking}
                    title={u.is_blocked ? 'Unblock user' : 'Block user'}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors disabled:opacity-30 ${
                      u.is_blocked
                        ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100'
                        : 'text-orange-500 bg-orange-50 hover:bg-orange-100'
                    }`}
                  >
                    {isBlocking ? (
                      <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : u.is_blocked ? (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0m-4 8v2m-6 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"/>
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                      </svg>
                    )}
                  </button>

                  {/* Delete — Super Admin only */}
                  {isSuperAdmin && (
                    <button
                      onClick={() => handleDelete(u)}
                      disabled={isDeleting}
                      title="Delete user"
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-rose-500 bg-rose-50 hover:bg-rose-100 disabled:opacity-30 transition-colors"
                    >
                      {isDeleting ? (
                        <div className="w-3.5 h-3.5 border-2 border-rose-400 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6M9 7V4h6v3m-9 0h12"/>
                        </svg>
                      )}
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <p className="text-[11px] text-gray-400 font-medium px-1">
        Your own account is excluded. Delete is available to Super Admin only.
      </p>

      {/* ── Edit User Modal ── */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Edit User</h3>
                <p className="text-[11px] text-blue-200 mt-0.5">Update name, email or role for {editUser.name}</p>
              </div>
              <button onClick={() => setEditUser(null)} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <form onSubmit={handleEditSave} className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  type="text" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Full name" required
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email</label>
                <input
                  type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))}
                  placeholder="Email address" required
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Role</label>
                <div className="relative">
                  <select
                    value={editForm.role} onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer"
                  >
                    {ASSIGNABLE_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                  <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                </div>
              </div>

              {editErr && (
                <p className="text-xs text-red-500 font-medium bg-red-50 px-3 py-2 rounded-lg">{editErr}</p>
              )}

              <div className="flex justify-end gap-3 pt-2 border-t border-gray-50">
                <button type="button" onClick={() => setEditUser(null)}
                  className="px-4 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-lg text-xs font-bold transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={editSaving}
                  className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-60">
                  {editSaving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
