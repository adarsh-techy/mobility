import { useEffect, useState } from 'react'
import axios from 'axios'

// ─── Constants ────────────────────────────────────────────────────────────────
const STATUSES = [
  { key: 'pending',    label: 'Pending',    color: 'amber',   dot: 'bg-amber-400' },
  { key: 'accepted',   label: 'Accepted',   color: 'blue',    dot: 'bg-blue-400' },
  { key: 'in_transit', label: 'In Transit', color: 'orange',  dot: 'bg-orange-400' },
  { key: 'completed',  label: 'Completed',  color: 'emerald', dot: 'bg-emerald-400' },
]

const STATUS_STYLE = {
  pending:    'bg-amber-50  text-amber-700  border-amber-200',
  accepted:   'bg-blue-50   text-blue-700   border-blue-200',
  in_transit: 'bg-orange-50 text-orange-700 border-orange-200',
  completed:  'bg-emerald-50 text-emerald-700 border-emerald-200',
}

const PRIORITY_STYLE = {
  urgent: 'bg-red-100 text-red-700',
  normal: 'bg-gray-100 text-gray-500',
}

function fmt(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// ─── Task Card ────────────────────────────────────────────────────────────────
function TaskCard({ task, onDelete, deleting }) {
  return (
    <div className={`bg-white rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden ${
      task.priority === 'urgent' ? 'border-red-200' : 'border-gray-100'
    }`}>
      {task.priority === 'urgent' && (
        <div className="h-1 bg-gradient-to-r from-red-400 to-rose-500" />
      )}
      <div className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#1a3a6b] text-xs">#{String(task.id).padStart(4,'0')}</span>
            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${PRIORITY_STYLE[task.priority] || PRIORITY_STYLE.normal}`}>
              {task.priority || 'normal'}
            </span>
          </div>
          <button onClick={() => onDelete(task.id)} disabled={deleting === task.id}
            className="p-1 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all disabled:opacity-40">
            {deleting === task.id ? (
              <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            )}
          </button>
        </div>

        {/* Vehicle */}
        <div className="flex items-center gap-3 mb-3">
          {task.image_url ? (
            <img src={task.image_url} alt={task.vehicle_model} className="w-14 h-9 object-cover rounded-lg border border-gray-100 shrink-0" />
          ) : (
            <div className="w-14 h-9 bg-[#e6f0fa] rounded-lg flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-[#1a3a6b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 17h2m14 0h2M5 17a2 2 0 104 0 2 2 0 00-4 0zm10 0a2 2 0 104 0 2 2 0 00-4 0zM5 10l1.5-4.5A2 2 0 018.4 4h7.2a2 2 0 011.9 1.5L19 10H5z"/></svg>
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-bold text-gray-800 truncate">{task.vehicle_model || 'Vehicle'}</p>
            {task.registration_number && <p className="text-[10px] text-gray-400 font-mono">{task.registration_number}</p>}
          </div>
        </div>

        {/* Route */}
        <div className="bg-gray-50 rounded-xl p-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">From Yard</p>
              <p className="text-[11px] font-bold text-gray-800 truncate">{task.from_yard_name || '—'}</p>
              {task.from_yard_location && <p className="text-[9px] text-gray-400 truncate">{task.from_yard_location}</p>}
            </div>
            <svg className="w-4 h-4 text-[#1a3a6b] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
            <div className="flex-1 min-w-0">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">To Showroom</p>
              <p className="text-[11px] font-bold text-emerald-700 truncate">{task.to_showroom}</p>
            </div>
          </div>
        </div>

        {/* Driver */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0 ${task.driver_name ? 'bg-[#1a3a6b]' : 'bg-gray-200'}`}>
              {task.driver_name ? task.driver_name[0].toUpperCase() : '?'}
            </div>
            <span className={`text-[11px] font-semibold ${task.driver_name ? 'text-gray-800' : 'text-gray-400 italic'}`}>
              {task.driver_name || 'Unassigned'}
            </span>
          </div>
          <span className="text-[9px] text-gray-400">{fmt(task.created_at)}</span>
        </div>

        {/* Notes */}
        {task.notes && (
          <p className="mt-2 text-[10px] text-gray-500 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5 italic line-clamp-2">
            {task.notes}
          </p>
        )}
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function DriverTasks() {
  const _cu = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const isSuperAdmin = _cu.role === 'Super Admin'

  const [tasks, setTasks]         = useState([])
  const [yardVehicles, setYardVehicles] = useState([])
  const [yardVehiclesLoading, setYardVehiclesLoading] = useState(false)
  const [yards, setYards]         = useState([])
  const [drivers, setDrivers]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [deleting, setDeleting]   = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [filterStatus, setFilterStatus] = useState('all')
  const [form, setForm] = useState({ vehicle_id: '', from_yard_id: '', to_showroom: '', driver_id: '', priority: 'normal', notes: '' })
  const [formError, setFormError] = useState('')

  // Add Driver modal state (Super Admin only)
  const [showDriverModal, setShowDriverModal] = useState(false)
  const [driverForm, setDriverForm] = useState({ name: '', email: '', password: '' })
  const [driverImage, setDriverImage] = useState(null)
  const [driverImagePreview, setDriverImagePreview] = useState(null)
  const [driverError, setDriverError] = useState('')
  const [driverSubmitting, setDriverSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  // Edit Driver modal state (Super Admin only)
  const [editDriver, setEditDriver] = useState(null)
  const [editDriverForm, setEditDriverForm] = useState({ name: '', email: '' })
  const [editDriverImage, setEditDriverImage] = useState(null)
  const [editDriverPreview, setEditDriverPreview] = useState(null)
  const [editDriverError, setEditDriverError] = useState('')
  const [editDriverSubmitting, setEditDriverSubmitting] = useState(false)
  const [blockingId, setBlockingId] = useState(null)
  const [deletingDriverId, setDeletingDriverId] = useState(null)

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    try {
      const [t, y, d] = await Promise.all([
        axios.get('/api/driver/all-tasks'),
        axios.get('/api/yard'),
        axios.get('/api/driver/all-drivers'),
      ])
      setTasks(t.data)
      setYards(y.data)
      setDrivers(d.data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  async function loadYardVehicles(yardId) {
    if (!yardId) { setYardVehicles([]); return }
    setYardVehiclesLoading(true)
    try {
      const res = await axios.get(`/api/yard/${yardId}/vehicles`)
      setYardVehicles(res.data)
    } catch (err) { console.error(err); setYardVehicles([]) }
    finally { setYardVehiclesLoading(false) }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    if (!form.to_showroom.trim()) { setFormError('Destination showroom is required.'); return }
    setSubmitting(true)
    try {
      await axios.post('/api/driver/all-tasks', {
        vehicle_id:   form.vehicle_id   || undefined,
        from_yard_id: form.from_yard_id || undefined,
        to_showroom:  form.to_showroom.trim(),
        driver_id:    form.driver_id    || undefined,
        priority:     form.priority,
        notes:        form.notes.trim() || undefined,
      })
      setShowModal(false)
      loadAll()
    } catch (err) { setFormError(err.response?.data?.error || 'Failed to create task.') }
    finally { setSubmitting(false) }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this driver task?')) return
    setDeleting(id)
    try {
      await axios.delete(`/api/driver/all-tasks/${id}`)
      setTasks(prev => prev.filter(t => t.id !== id))
    } catch (err) { alert(err.response?.data?.error || 'Delete failed.') }
    finally { setDeleting(null) }
  }

  function openDriverModal() {
    setDriverForm({ name: '', email: '', password: '' })
    setDriverImage(null)
    setDriverImagePreview(null)
    setDriverError('')
    setShowPassword(false)
    setShowDriverModal(true)
  }

  function handleDriverImageChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setDriverImage(file)
    setDriverImagePreview(URL.createObjectURL(file))
  }

  async function handleDriverSubmit(e) {
    e.preventDefault()
    setDriverError('')
    if (!driverForm.name.trim() || !driverForm.email.trim() || !driverForm.password.trim()) {
      setDriverError('Name, email and password are required.')
      return
    }
    setDriverSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('name', driverForm.name.trim())
      fd.append('email', driverForm.email.trim())
      fd.append('password', driverForm.password)
      if (driverImage) fd.append('avatar', driverImage)
      const res = await axios.post('/api/driver/create-driver', fd)
      setDrivers(prev => [...prev, res.data])
      setShowDriverModal(false)
    } catch (err) {
      setDriverError(err.response?.data?.error || 'Failed to create driver.')
    } finally {
      setDriverSubmitting(false)
    }
  }

  function openEditDriver(d) {
    setEditDriver(d)
    setEditDriverForm({ name: d.name, email: d.email })
    setEditDriverImage(null)
    setEditDriverPreview(d.avatar || null)
    setEditDriverError('')
  }

  function handleEditDriverImage(e) {
    const file = e.target.files[0]
    if (!file) return
    setEditDriverImage(file)
    setEditDriverPreview(URL.createObjectURL(file))
  }

  async function handleEditDriverSave(e) {
    e.preventDefault()
    setEditDriverError('')
    setEditDriverSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('name', editDriverForm.name.trim())
      fd.append('email', editDriverForm.email.trim())
      if (editDriverImage) fd.append('avatar', editDriverImage)
      const res = await axios.patch(`/api/driver/${editDriver.id}/profile`, fd)
      setDrivers(prev => prev.map(d => d.id === editDriver.id ? { ...d, ...res.data } : d))
      setEditDriver(null)
    } catch (err) {
      setEditDriverError(err.response?.data?.error || 'Failed to save changes')
    } finally {
      setEditDriverSubmitting(false)
    }
  }

  async function handleToggleBlock(driver) {
    setBlockingId(driver.id)
    try {
      const res = await axios.patch(`/api/users/${driver.id}/block`)
      setDrivers(prev => prev.map(d => d.id === driver.id ? { ...d, is_blocked: res.data.is_blocked } : d))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update status')
    } finally {
      setBlockingId(null)
    }
  }

  async function handleDeleteDriver(driver) {
    if (!window.confirm(`Permanently delete driver "${driver.name}"? This cannot be undone.`)) return
    setDeletingDriverId(driver.id)
    try {
      await axios.delete(`/api/users/${driver.id}`)
      setDrivers(prev => prev.filter(d => d.id !== driver.id))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete driver')
    } finally {
      setDeletingDriverId(null)
    }
  }

  const filtered = filterStatus === 'all' ? tasks : tasks.filter(t => t.status === filterStatus)

  // Stats
  const stats = {
    total:      tasks.length,
    pending:    tasks.filter(t => t.status === 'pending').length,
    in_transit: tasks.filter(t => t.status === 'in_transit').length,
    completed:  tasks.filter(t => t.status === 'completed').length,
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[28px] font-bold text-[#1a3a6b]">Driver Management</h2>
          <p className="text-sm text-gray-500 font-medium mt-0.5">Assign and track yard-to-showroom vehicle deliveries.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={loadAll} className="p-2.5 rounded-xl border border-gray-200 text-gray-400 hover:text-[#1a3a6b] hover:border-[#1a3a6b] hover:bg-[#e6f0fa] transition-all" title="Refresh">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          </button>
          {isSuperAdmin && (
            <button onClick={openDriverModal}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
              Add Driver
            </button>
          )}
          <button onClick={() => { setForm({ vehicle_id: '', from_yard_id: '', to_showroom: '', driver_id: '', priority: 'normal', notes: '' }); setFormError(''); setYardVehicles([]); setShowModal(true) }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1a3a6b] hover:bg-[#152e55] text-white text-sm font-bold transition-colors shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
            Assign Task
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Tasks',  value: stats.total,      icon: '📋', bg: 'bg-[#e6f0fa]',  text: 'text-[#1a3a6b]' },
          { label: 'Pending',      value: stats.pending,    icon: '⏳', bg: 'bg-amber-50',   text: 'text-amber-700' },
          { label: 'In Transit',   value: stats.in_transit, icon: '🚛', bg: 'bg-orange-50',  text: 'text-orange-700' },
          { label: 'Delivered',    value: stats.completed,  icon: '✅', bg: 'bg-emerald-50', text: 'text-emerald-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center text-xl shrink-0`}>{s.icon}</div>
            <div>
              <p className={`text-xl font-extrabold ${s.text}`}>{s.value}</p>
              <p className="text-[10px] text-gray-400 font-semibold">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Driver roster */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
          <div>
            <h3 className="text-sm font-bold text-gray-800">Driver Roster</h3>
            <p className="text-[10px] text-gray-400 mt-0.5">{drivers.length} registered driver{drivers.length !== 1 ? 's' : ''}</p>
          </div>
        </div>

        {drivers.length === 0 ? (
          <div className="py-12 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"/></svg>
            </div>
            <p className="text-sm font-bold text-gray-400">No drivers yet</p>
            <p className="text-xs text-gray-300 mt-0.5">Use "Add Driver" to create driver accounts.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-0 divide-y sm:divide-y-0">
            {drivers.map(d => {
              const activeTasks = tasks.filter(t => t.driver_id === d.id && t.status !== 'completed').length
              const isBlocked = d.is_blocked
              return (
                <div key={d.id} className={`flex flex-col p-5 border-b border-gray-50 last:border-b-0 transition-colors ${isBlocked ? 'bg-red-50/40' : 'hover:bg-gray-50/60'}`}>
                  {/* Avatar + name row */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="relative shrink-0">
                      <div className={`w-12 h-12 rounded-full overflow-hidden border-2 ${isBlocked ? 'border-red-200' : 'border-gray-100'}`}>
                        {d.avatar ? (
                          <img src={d.avatar} alt={d.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className={`w-full h-full flex items-center justify-center text-white text-base font-extrabold ${isBlocked ? 'bg-red-300' : activeTasks > 0 ? 'bg-[#1a3a6b]' : 'bg-gray-400'}`}>
                            {d.name[0].toUpperCase()}
                          </div>
                        )}
                      </div>
                      {/* Status dot */}
                      <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${isBlocked ? 'bg-red-400' : activeTasks > 0 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-bold truncate ${isBlocked ? 'text-red-600 line-through' : 'text-gray-900'}`}>{d.name}</p>
                      <p className="text-[10px] text-gray-400 truncate">{d.email}</p>
                    </div>
                  </div>

                  {/* Status badge */}
                  <div className="mb-3">
                    {isBlocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-red-100 text-red-600 rounded-full text-[9px] font-bold uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Blocked
                      </span>
                    ) : (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${activeTasks > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${activeTasks > 0 ? 'bg-amber-400' : 'bg-emerald-400'}`} />
                        {activeTasks > 0 ? `${activeTasks} active task${activeTasks > 1 ? 's' : ''}` : 'Available'}
                      </span>
                    )}
                  </div>

                  {/* Actions — Super Admin only */}
                  {isSuperAdmin && (
                    <div className="flex items-center gap-1.5 mt-auto pt-2 border-t border-gray-100">
                      {/* Edit */}
                      <button onClick={() => openEditDriver(d)} title="Edit"
                        className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#e6f0fa] hover:bg-[#1a3a6b] text-[#1a3a6b] hover:text-white text-[10px] font-bold transition-colors">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H8v-2.414a2 2 0 01.586-1.414z"/></svg>
                        Edit
                      </button>
                      {/* Block / Unblock */}
                      <button onClick={() => handleToggleBlock(d)} disabled={blockingId === d.id} title={isBlocked ? 'Unblock' : 'Block'}
                        className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-bold transition-colors disabled:opacity-50 ${isBlocked ? 'bg-emerald-50 hover:bg-emerald-500 text-emerald-700 hover:text-white' : 'bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white'}`}>
                        {blockingId === d.id ? (
                          <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                        ) : isBlocked ? (
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"/></svg>
                        ) : (
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                        )}
                        {isBlocked ? 'Unblock' : 'Block'}
                      </button>
                      {/* Delete */}
                      <button onClick={() => handleDeleteDriver(d)} disabled={deletingDriverId === d.id} title="Delete"
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-red-50 hover:bg-red-500 text-red-400 hover:text-white transition-colors disabled:opacity-50 shrink-0">
                        {deletingDriverId === d.id ? (
                          <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                        ) : (
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Filter pills */}
      <div className="flex items-center gap-2 flex-wrap">
        {[{ key: 'all', label: 'All Tasks' }, ...STATUSES].map(s => (
          <button key={s.key} onClick={() => setFilterStatus(s.key)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
              filterStatus === s.key
                ? 'bg-[#1a3a6b] text-white border-[#1a3a6b]'
                : 'bg-white text-gray-500 border-gray-200 hover:border-[#1a3a6b] hover:text-[#1a3a6b]'
            }`}>
            {s.label || s.key} ({s.key === 'all' ? tasks.length : tasks.filter(t => t.status === s.key).length})
          </button>
        ))}
      </div>

      {/* Task grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent" />
          <p className="text-sm text-gray-400 mt-3">Loading tasks...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <div className="w-16 h-16 bg-[#e6f0fa] rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-[#1a3a6b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 17h2m14 0h2M5 17a2 2 0 104 0 2 2 0 00-4 0zm10 0a2 2 0 104 0 2 2 0 00-4 0zM5 10l1.5-4.5A2 2 0 018.4 4h7.2a2 2 0 011.9 1.5L19 10H5z"/></svg>
          </div>
          <p className="font-bold text-gray-500">No tasks found</p>
          <p className="text-sm text-gray-400 mt-1">Click "Assign Task" to create a driver assignment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(task => (
            <TaskCard key={task.id} task={task} onDelete={handleDelete} deleting={deleting} />
          ))}
        </div>
      )}

      {/* ── Assign Task Modal ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">

            {/* Modal header */}
            <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2a5298] px-6 py-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">Assign Driver Task</h3>
                  <p className="text-xs text-blue-200 mt-0.5">Schedule a yard → showroom vehicle delivery</p>
                </div>
                <button onClick={() => setShowModal(false)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {formError && (
                <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm font-medium">{formError}</div>
              )}

              {/* From Yard */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1.5">From Yard</label>
                <select value={form.from_yard_id}
                  onChange={e => { setForm(f => ({ ...f, from_yard_id: e.target.value, vehicle_id: '' })); loadYardVehicles(e.target.value) }}
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#1a3a6b] appearance-none">
                  <option value="">— Select Yard —</option>
                  {yards.map(y => (
                    <option key={y.id} value={y.id}>{y.name}{y.location ? ` — ${y.location}` : ''}</option>
                  ))}
                </select>
              </div>

              {/* Vehicle — loaded from selected yard */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1.5">Vehicle in Yard</label>
                <select value={form.vehicle_id} onChange={e => setForm(f => ({ ...f, vehicle_id: e.target.value }))}
                  disabled={!form.from_yard_id || yardVehiclesLoading}
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#1a3a6b] appearance-none disabled:opacity-50 disabled:cursor-not-allowed">
                  <option value="">
                    {!form.from_yard_id ? '— Select a yard first —' : yardVehiclesLoading ? 'Loading vehicles…' : '— Select Vehicle —'}
                  </option>
                  {yardVehicles.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.model}{v.registration_number ? ` (${v.registration_number})` : ''}{v.color ? ` — ${v.color}` : ''}
                    </option>
                  ))}
                </select>
                {form.from_yard_id && !yardVehiclesLoading && yardVehicles.length === 0 && (
                  <p className="text-[10px] text-amber-600 font-semibold mt-1">No vehicles currently in this yard.</p>
                )}
                {form.from_yard_id && !yardVehiclesLoading && yardVehicles.length > 0 && (
                  <p className="text-[10px] text-gray-400 mt-1">{yardVehicles.length} vehicle{yardVehicles.length !== 1 ? 's' : ''} available in this yard.</p>
                )}
              </div>

              {/* To Showroom */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1.5">Destination Showroom <span className="text-red-500">*</span></label>
                <input type="text" value={form.to_showroom} onChange={e => setForm(f => ({ ...f, to_showroom: e.target.value }))}
                  placeholder="e.g. QNL Mobility Kochi Showroom" required
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
              </div>

              {/* Assign Driver */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1.5">Assign Driver</label>
                <select value={form.driver_id} onChange={e => setForm(f => ({ ...f, driver_id: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-700 bg-white focus:outline-none focus:border-[#1a3a6b] appearance-none">
                  <option value="">— Unassigned (any driver can accept) —</option>
                  {drivers.filter(d => !d.is_blocked).map(d => {
                    const busy = tasks.filter(t => t.driver_id === d.id && t.status !== 'completed').length
                    return <option key={d.id} value={d.id}>{d.name}{busy > 0 ? ` (${busy} active task${busy > 1 ? 's' : ''})` : ' ✓ Available'}</option>
                  })}
                </select>
              </div>

              {/* Priority */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1.5">Priority</label>
                <div className="flex gap-3">
                  {['normal', 'urgent'].map(p => (
                    <button key={p} type="button" onClick={() => setForm(f => ({ ...f, priority: p }))}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold border-2 transition-all ${
                        form.priority === p
                          ? p === 'urgent' ? 'bg-red-50 border-red-400 text-red-600' : 'bg-blue-50 border-[#1a3a6b] text-[#1a3a6b]'
                          : 'bg-white border-gray-200 text-gray-400 hover:border-gray-300'
                      }`}>
                      {p === 'urgent' ? '🚨 URGENT' : '✅ Normal'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-bold text-gray-600 mb-1.5">Notes (optional)</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2}
                  placeholder="Special instructions for the driver..."
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] resize-none" />
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={submitting}
                  className="flex-1 py-2.5 rounded-xl bg-[#1a3a6b] hover:bg-[#152e55] text-white text-sm font-bold transition-colors disabled:opacity-60">
                  {submitting ? 'Creating...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Driver Modal (Super Admin only) ── */}
      {editDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setEditDriver(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2a5298] px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Edit Driver</h3>
                <p className="text-blue-200 text-xs mt-0.5">Update profile details</p>
              </div>
              <button onClick={() => setEditDriver(null)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <form onSubmit={handleEditDriverSave} className="px-6 py-5 space-y-4">
              {editDriverError && (
                <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm font-medium">{editDriverError}</div>
              )}

              {/* Avatar */}
              <div className="flex justify-center">
                <label className="relative cursor-pointer group">
                  <input type="file" accept="image/*" className="hidden" onChange={handleEditDriverImage} />
                  <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-gray-100 shadow-md group-hover:border-[#1a3a6b]/40 transition-all">
                    {editDriverPreview ? (
                      <img src={editDriverPreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-400 text-2xl font-extrabold group-hover:text-[#1a3a6b] transition-colors">
                        {editDriverForm.name?.[0]?.toUpperCase() || '?'}
                      </div>
                    )}
                  </div>
                  <div className="absolute bottom-0 right-0 w-6 h-6 bg-[#1a3a6b] rounded-full flex items-center justify-center border-2 border-white shadow">
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H8v-2.414a2 2 0 01.586-1.414z"/></svg>
                  </div>
                </label>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Full Name</label>
                <input type="text" value={editDriverForm.name}
                  onChange={e => setEditDriverForm(f => ({ ...f, name: e.target.value }))}
                  required
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-medium" />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Email</label>
                <input type="email" value={editDriverForm.email}
                  onChange={e => setEditDriverForm(f => ({ ...f, email: e.target.value }))}
                  required
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-medium" />
              </div>

              <div className="flex gap-3 pt-1 border-t border-gray-100">
                <button type="button" onClick={() => setEditDriver(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={editDriverSubmitting}
                  className="flex-1 py-2.5 rounded-xl bg-[#1a3a6b] hover:bg-[#152e55] text-white text-sm font-bold transition-colors disabled:opacity-60">
                  {editDriverSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Add Driver Modal (Super Admin only) ── */}
      {showDriverModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowDriverModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

            {/* Header */}
            <div className="bg-gradient-to-r from-emerald-700 to-emerald-500 px-6 py-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Add New Driver</h3>
                <p className="text-emerald-100 text-xs mt-0.5">Create a driver account with login credentials</p>
              </div>
              <button onClick={() => setShowDriverModal(false)}
                className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <form onSubmit={handleDriverSubmit} className="px-6 py-5 space-y-4">
              {driverError && (
                <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm font-medium">{driverError}</div>
              )}

              {/* Profile Picture */}
              <div className="flex flex-col items-center gap-3">
                <label className="relative cursor-pointer group">
                  <input type="file" accept="image/*" className="hidden" onChange={handleDriverImageChange} />
                  <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-gray-100 shadow-md group-hover:border-emerald-300 transition-all">
                    {driverImagePreview ? (
                      <img src={driverImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center gap-1">
                        <svg className="w-7 h-7 text-gray-400 group-hover:text-emerald-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                        </svg>
                      </div>
                    )}
                  </div>
                  {/* Camera badge */}
                  <div className="absolute bottom-0 right-0 w-7 h-7 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white shadow">
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
                  </div>
                </label>
                <p className="text-[10px] text-gray-400 font-medium">Click to upload profile photo <span className="text-gray-300">(optional)</span></p>
              </div>

              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={driverForm.name}
                  onChange={e => setDriverForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Arun Kumar"
                  required
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors font-medium"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Gmail Address</label>
                <div className="relative">
                  <input
                    type="email"
                    value={driverForm.email}
                    onChange={e => setDriverForm(f => ({ ...f, email: e.target.value }))}
                    placeholder="driver@gmail.com"
                    required
                    className="w-full border border-gray-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors font-medium"
                  />
                  <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
                  </svg>
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={driverForm.password}
                    onChange={e => setDriverForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Min. 6 characters"
                    required
                    minLength={6}
                    className="w-full border border-gray-200 rounded-xl pl-10 pr-10 py-2.5 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-colors font-medium"
                  />
                  <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
                  </svg>
                  <button type="button" onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors">
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-1 border-t border-gray-100">
                <button type="button" onClick={() => setShowDriverModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={driverSubmitting}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors disabled:opacity-60">
                  {driverSubmitting ? 'Creating...' : 'Create Driver'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
