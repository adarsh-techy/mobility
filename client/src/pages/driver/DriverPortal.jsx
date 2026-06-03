import { useEffect, useState, useCallback } from 'react'
import axios from 'axios'

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_META = {
  pending:    { label: 'Awaiting Acceptance', color: '#f59e0b', bg: '#fffbeb', border: '#fcd34d' },
  accepted:   { label: 'Ready for Pickup',    color: '#3b82f6', bg: '#eff6ff', border: '#93c5fd' },
  in_transit: { label: 'En Route to Showroom',color: '#f97316', bg: '#fff7ed', border: '#fdba74' },
  completed:  { label: 'Delivered ✓',         color: '#10b981', bg: '#ecfdf5', border: '#6ee7b7' },
}

const STEPS = [
  { key: 'accepted',   icon: '✓', label: 'Accepted' },
  { key: 'in_transit', icon: '🚛', label: 'Picked Up' },
  { key: 'completed',  icon: '🏠', label: 'Delivered' },
]

function getStepIndex(status) {
  if (status === 'accepted')   return 0
  if (status === 'in_transit') return 1
  if (status === 'completed')  return 2
  return -1
}

// ─── Progress Steps ───────────────────────────────────────────────────────────
function ProgressSteps({ status }) {
  const active = getStepIndex(status)
  return (
    <div className="flex items-center justify-between px-1 py-3">
      {STEPS.map((step, i) => {
        const done    = i <= active
        const current = i === active
        return (
          <div key={step.key} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base font-bold mb-1.5 transition-all duration-500 ${
                done
                  ? 'bg-white shadow-lg shadow-white/30 text-[#1a3a6b]'
                  : 'bg-white/10 text-white/30'
              } ${current ? 'ring-4 ring-white/30 scale-110' : ''}`}>
                {done ? step.icon : i + 1}
              </div>
              <span className={`text-[9px] font-bold uppercase tracking-wider text-center ${done ? 'text-white' : 'text-white/40'}`}>
                {step.label}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`h-0.5 flex-1 mx-1 mb-5 rounded transition-all duration-700 ${
                i < active ? 'bg-white' : 'bg-white/20'
              }`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── Active Task Card ─────────────────────────────────────────────────────────
function ActiveTaskCard({ task, actionLoading, onAction }) {
  const { status } = task
  const meta = STATUS_META[status] || STATUS_META.pending
  const isUrgent = task.priority === 'urgent'

  return (
    <div className="rounded-2xl overflow-hidden shadow-2xl" style={{ background: '#fff', border: `2px solid ${meta.border}` }}>

      {/* Card top — status gradient */}
      <div className="relative px-5 py-4" style={{ background: `linear-gradient(135deg, #1a3a6b 0%, #2a5298 100%)` }}>
        {isUrgent && (
          <div className="absolute top-0 left-0 right-0 bg-red-500 text-white text-[9px] font-black uppercase tracking-widest text-center py-1 animate-pulse">
            🚨 URGENT DELIVERY
          </div>
        )}
        <div className={isUrgent ? 'mt-5' : ''}>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">Task #{String(task.id).padStart(4,'0')}</span>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full" style={{ background: meta.bg, color: meta.color }}>
              {meta.label}
            </span>
          </div>
          <ProgressSteps status={status} />
        </div>
      </div>

      <div className="p-5 space-y-4">

        {/* Vehicle card */}
        <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 border border-gray-100">
          {task.image_url ? (
            <img src={task.image_url} alt={task.vehicle_model} className="w-20 h-14 object-cover rounded-xl border border-gray-100 shrink-0" />
          ) : (
            <div className="w-20 h-14 bg-[#e6f0fa] rounded-xl flex items-center justify-center shrink-0">
              <svg className="w-8 h-8 text-[#1a3a6b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 17h2m14 0h2M5 17a2 2 0 104 0 2 2 0 00-4 0zm10 0a2 2 0 104 0 2 2 0 00-4 0zM5 10l1.5-4.5A2 2 0 018.4 4h7.2a2 2 0 011.9 1.5L19 10H5z"/></svg>
            </div>
          )}
          <div>
            <p className="text-sm font-extrabold text-gray-900">{task.vehicle_model || 'Vehicle'}</p>
            {task.registration_number && (
              <p className="text-xs text-gray-500 font-mono mt-0.5">{task.registration_number}</p>
            )}
            <span className="mt-1 inline-block text-[10px] font-bold text-[#1a3a6b] bg-[#e6f0fa] px-2 py-0.5 rounded">Vehicle</span>
          </div>
        </div>

        {/* Route */}
        <div className="relative">
          {/* From */}
          <div className="flex items-start gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-[#e6f0fa] flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-4 h-4 text-[#1a3a6b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            </div>
            <div className="flex-1 bg-gray-50 rounded-xl p-3 border border-gray-100">
              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Pickup From</p>
              <p className="text-sm font-bold text-gray-900">{task.from_yard_name || 'Yard'}</p>
              {task.from_yard_location && <p className="text-xs text-gray-400 mt-0.5">{task.from_yard_location}</p>}
            </div>
          </div>

          {/* Connector */}
          <div className="ml-4.5 pl-4 border-l-2 border-dashed border-gray-200 h-4 mb-3" />

          {/* To */}
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 mt-0.5">
              <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            </div>
            <div className="flex-1 bg-emerald-50 rounded-xl p-3 border border-emerald-100">
              <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-wider mb-0.5">Deliver To</p>
              <p className="text-sm font-bold text-emerald-800">{task.to_showroom}</p>
            </div>
          </div>
        </div>

        {/* Notes */}
        {task.notes && (
          <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3 flex items-start gap-2">
            <span className="text-sm shrink-0">📝</span>
            <p className="text-xs text-amber-800 italic">{task.notes}</p>
          </div>
        )}

        {/* Action Button */}
        {status === 'pending' && (
          <button onClick={() => onAction(task.id, 'accept')} disabled={!!actionLoading}
            className="w-full py-4 rounded-2xl text-white text-sm font-black flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 hover:scale-[1.02] active:scale-[0.98] shadow-lg"
            style={{ background: 'linear-gradient(135deg, #1a3a6b, #2a5298)' }}>
            {actionLoading === `${task.id}-accept` ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Accepting…</>
            ) : (
              <><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg> Accept Task</>
            )}
          </button>
        )}
        {status === 'accepted' && (
          <button onClick={() => onAction(task.id, 'pickup')} disabled={!!actionLoading}
            className="w-full py-4 rounded-2xl text-white text-sm font-black flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 hover:scale-[1.02] active:scale-[0.98] shadow-lg"
            style={{ background: 'linear-gradient(135deg, #f97316, #ef4444)' }}>
            {actionLoading === `${task.id}-pickup` ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Confirming…</>
            ) : (
              <><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 17h2m14 0h2M5 17a2 2 0 104 0 2 2 0 00-4 0zm10 0a2 2 0 104 0 2 2 0 00-4 0zM5 10l1.5-4.5A2 2 0 018.4 4h7.2a2 2 0 011.9 1.5L19 10H5z"/></svg> Confirm Pickup from Yard</>
            )}
          </button>
        )}
        {status === 'in_transit' && (
          <button onClick={() => onAction(task.id, 'complete')} disabled={!!actionLoading}
            className="w-full py-4 rounded-2xl text-white text-sm font-black flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 hover:scale-[1.02] active:scale-[0.98] shadow-lg"
            style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}>
            {actionLoading === `${task.id}-complete` ? (
              <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Confirming…</>
            ) : (
              <><svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg> Arrived at Showroom ✓</>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

// ─── Main Driver Portal ───────────────────────────────────────────────────────
export default function DriverPortal() {
  const [tasks, setTasks]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [location, setLocation]         = useState('')
  const [savedLocation, setSavedLocation] = useState('')
  const [savingLoc, setSavingLoc]       = useState(false)
  const [actionLoading, setActionLoading] = useState(null)
  const [showCompleted, setShowCompleted] = useState(false)
  const [tab, setTab]                   = useState('mine')   // mine | available
  const [avatar, setAvatar]             = useState(null)
  const [avatarUploading, setAvatarUploading] = useState(false)

  const user = useCallback(() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
  }, [])()

  useEffect(() => {
    loadTasks()
    if (user.location) { setLocation(user.location); setSavedLocation(user.location) }
    if (user.avatar)   { setAvatar(user.avatar) }
  }, [])

  async function handleAvatarChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setAvatarUploading(true)
    try {
      const fd = new FormData()
      fd.append('avatar', file)
      const res = await axios.patch('/api/driver/avatar', fd)
      setAvatar(res.data.avatar)
      localStorage.setItem('user', JSON.stringify({ ...user, avatar: res.data.avatar }))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to upload photo')
    } finally {
      setAvatarUploading(false)
      e.target.value = ''
    }
  }

  function loadTasks() {
    setLoading(true)
    axios.get('/api/driver/tasks').then(r => setTasks(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  async function updateLocation() {
    if (!location.trim() || location === savedLocation) return
    setSavingLoc(true)
    try {
      await axios.patch('/api/driver/location', { location })
      setSavedLocation(location)
      localStorage.setItem('user', JSON.stringify({ ...user, location }))
    } catch (err) { alert(err.response?.data?.error || 'Failed') }
    finally { setSavingLoc(false) }
  }

  async function handleAction(taskId, action) {
    setActionLoading(`${taskId}-${action}`)
    try {
      const res = await axios.patch(`/api/driver/tasks/${taskId}/${action}`)
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...res.data } : t))
    } catch (err) { alert(err.response?.data?.error || 'Action failed') }
    finally { setActionLoading(null) }
  }

  const myTasks        = tasks.filter(t => t.driver_id === user.id || t.driver_name === user.name)
  const available      = tasks.filter(t => !t.driver_id && t.status === 'pending')
  const activeTasks    = myTasks.filter(t => t.status !== 'completed')
  const completedTasks = myTasks.filter(t => t.status === 'completed')

  const displayTasks = tab === 'mine' ? activeTasks : available

  return (
    <div className="min-h-screen bg-gray-50">

      {/* ── Top Header ── */}
      <div className="relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0f2243 0%, #1a3a6b 60%, #2a5298 100%)' }}>
        {/* Decorative circles */}
        <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/5" />
        <div className="absolute top-4 right-12 w-20 h-20 rounded-full bg-white/5" />

        <div className="relative px-5 pt-6 pb-4">
          {/* Greeting */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              {/* Avatar with upload */}
              <label className="relative cursor-pointer shrink-0 group">
                <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} disabled={avatarUploading} />
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white/30 group-hover:border-white/70 transition-all">
                  {avatarUploading ? (
                    <div className="w-full h-full bg-white/10 flex items-center justify-center">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    </div>
                  ) : avatar ? (
                    <img src={avatar} alt={user.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-white/20 flex items-center justify-center text-white text-xl font-extrabold">
                      {(user.name || 'D')[0].toUpperCase()}
                    </div>
                  )}
                </div>
                {/* Camera overlay */}
                <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/>
                  </svg>
                </div>
              </label>
              <div>
                <p className="text-blue-300 text-xs font-semibold uppercase tracking-widest">Driver Portal</p>
                <h1 className="text-white text-xl font-extrabold mt-0.5">{user.name || 'Driver'} 👋</h1>
              </div>
            </div>
            <button onClick={loadTasks} className="w-9 h-9 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-all">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { v: activeTasks.length,    label: 'Active',    color: '#fbbf24' },
              { v: available.length,      label: 'Available', color: '#34d399' },
              { v: completedTasks.length, label: 'Delivered', color: '#60a5fa' },
            ].map(s => (
              <div key={s.label} className="bg-white/10 rounded-xl px-3 py-2.5 text-center">
                <p className="text-lg font-extrabold" style={{ color: s.color }}>{s.v}</p>
                <p className="text-[9px] text-blue-200 font-bold uppercase tracking-wider">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Location */}
          <div className="bg-white/10 rounded-xl px-4 py-3 mb-2">
            <p className="text-[10px] text-blue-300 font-bold uppercase tracking-wider mb-1.5">📍 My Location</p>
            <div className="flex gap-2">
              <input value={location} onChange={e => setLocation(e.target.value)} onKeyDown={e => e.key === 'Enter' && updateLocation()}
                placeholder="e.g. Kaloor Junction, Kochi"
                className="flex-1 bg-white/10 border border-white/20 rounded-xl px-3 py-2 text-xs text-white placeholder-blue-300 focus:outline-none focus:border-white/50 font-medium" />
              <button onClick={updateLocation} disabled={savingLoc || !location.trim() || location === savedLocation}
                className="px-4 py-2 rounded-xl bg-white text-[#1a3a6b] text-xs font-black transition-all disabled:opacity-40 hover:scale-105 active:scale-95">
                {savingLoc ? '…' : 'Save'}
              </button>
            </div>
            {savedLocation && (
              <p className="text-[10px] text-emerald-300 font-semibold mt-1.5 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                {savedLocation}
              </p>
            )}
          </div>
        </div>

        {/* Tab switch */}
        <div className="flex mx-5 mb-5 bg-white/10 rounded-xl p-1 gap-1">
          {[['mine', 'My Tasks'], ['available', 'Available Tasks']].map(([key, lbl]) => (
            <button key={key} onClick={() => setTab(key)}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${tab === key ? 'bg-white text-[#1a3a6b] shadow-sm' : 'text-blue-200 hover:text-white'}`}>
              {lbl}
              {key === 'available' && available.length > 0 && (
                <span className="ml-1.5 bg-amber-400 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{available.length}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tasks ── */}
      <div className="p-5 space-y-4">

        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent" />
            <p className="text-sm text-gray-400 mt-3">Loading tasks...</p>
          </div>
        ) : displayTasks.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
            <div className="w-14 h-14 bg-[#e6f0fa] rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
              {tab === 'mine' ? '🎉' : '🚗'}
            </div>
            <p className="font-bold text-gray-700 text-base">
              {tab === 'mine' ? 'No active tasks' : 'No available tasks'}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              {tab === 'mine' ? 'All caught up! Check "Available Tasks" for new pickups.' : 'All tasks have been claimed. Check back soon.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayTasks.map(task => (
              <ActiveTaskCard key={task.id} task={task} actionLoading={actionLoading} onAction={handleAction} />
            ))}
          </div>
        )}

        {/* Completed tasks */}
        {completedTasks.length > 0 && tab === 'mine' && (
          <div>
            <button onClick={() => setShowCompleted(v => !v)}
              className="flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-gray-700 mb-3 transition-colors w-full">
              <svg className={`w-4 h-4 transition-transform ${showCompleted ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
              Completed Deliveries ({completedTasks.length})
              <span className="ml-auto text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                All Done ✓
              </span>
            </button>

            {showCompleted && (
              <div className="space-y-2">
                {completedTasks.map(task => (
                  <div key={task.id} className="bg-white rounded-xl border border-emerald-100 shadow-sm px-4 py-3.5 flex items-center gap-4">
                    <div className="w-9 h-9 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 text-base">✅</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-800 truncate">
                        #{String(task.id).padStart(4,'0')} — {task.vehicle_model || 'Vehicle'}
                        {task.registration_number ? ` (${task.registration_number})` : ''}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5 truncate">
                        {task.from_yard_name ? `${task.from_yard_name}` : 'Yard'} → {task.to_showroom}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-bold text-emerald-600 block">Delivered</span>
                      {task.completed_at && (
                        <span className="text-[9px] text-gray-400">{new Date(task.completed_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
