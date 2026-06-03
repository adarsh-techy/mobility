import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import axios from 'axios'

function fmtDate(d) { if (!d) return '—'; return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
function fmtTime(d) { if (!d) return '—'; return new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }
function initials(name = '') { return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) }
function toLocalDT(d) {
  if (!d) return ''
  const dt = new Date(d)
  const p = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${p(dt.getMonth()+1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}`
}

const STATUS_STYLES = {
  confirmed: 'bg-blue-100 text-blue-700',
  pending:   'bg-yellow-100 text-yellow-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-rose-100 text-rose-700',
  scheduled: 'bg-indigo-100 text-indigo-700',
  blocked:   'bg-gray-200 text-gray-600',
}

const inp = 'w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]'
const lbl = 'block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider'

function Sel({ value, onChange, children }) {
  return (
    <div className="relative">
      <select value={value} onChange={e => onChange(e.target.value)}
        className={`${inp} appearance-none cursor-pointer`}>
        {children}
      </select>
      <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20">
        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
      </svg>
    </div>
  )
}

export default function TestDriveDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const isSuperAdmin = currentUser.role === 'Super Admin'
  const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(currentUser.role)

  const [drive, setDrive]     = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [eForm, setEForm]     = useState({})
  const [eSaving, setESaving] = useState(false)
  const [statusMenu, setStatusMenu] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    axios.get(`/api/test-drives/${id}`)
      .then(r => setDrive(r.data))
      .catch(() => navigate('/test-drives'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    function click(e) { if (menuRef.current && !menuRef.current.contains(e.target)) setStatusMenu(false) }
    document.addEventListener('mousedown', click)
    return () => document.removeEventListener('mousedown', click)
  }, [])

  function openEdit() {
    setEForm({
      customer_name:      drive.customer_name || '',
      phone:              drive.phone || '',
      scheduled_at:       toLocalDT(drive.scheduled_at),
      assigned_executive: drive.assigned_executive || '',
      notes:              drive.notes || '',
      colour:             drive.colour || '',
      location_type:      drive.location_type || 'Showroom',
      dealership:         drive.dealership || '',
      status:             drive.status || 'scheduled',
    })
    setEditing(true)
  }

  function ef(field) { return val => setEForm(p => ({ ...p, [field]: val })) }

  async function handleSave(e) {
    e.preventDefault()
    setESaving(true)
    try {
      const r = await axios.patch(`/api/test-drives/${id}`, eForm)
      setDrive(prev => ({ ...prev, ...r.data }))
      setEditing(false)
    } catch (err) { alert(err.response?.data?.error || 'Failed to save') }
    finally { setESaving(false) }
  }

  async function updateStatus(status) {
    setUpdatingStatus(true)
    setStatusMenu(false)
    try {
      const r = await axios.patch(`/api/test-drives/${id}/status`, { status })
      setDrive(prev => ({ ...prev, ...r.data }))
    } catch (err) { alert(err.response?.data?.error || 'Failed') }
    finally { setUpdatingStatus(false) }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this test drive request? This cannot be undone.')) return
    try {
      await axios.delete(`/api/test-drives/${id}`)
      navigate('/test-drives')
    } catch (err) { alert(err.response?.data?.error || 'Failed to delete') }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent" />
    </div>
  )

  if (!drive) return null

  const vehicleImg   = drive.vehicle_image
  const vehicleModel = drive.vehicle_model || 'Fleet Vehicle'
  const fuelType     = drive.fleet_fuel_type || drive.vehicle_type || '—'
  const transmission = drive.fleet_transmission || '—'
  const regNum       = drive.fleet_reg_number || drive.registration_number || '—'
  const year         = drive.fleet_year || '—'

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/test-drives')}
            className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
            </svg>
          </button>
          <div>
            <h2 className="text-[22px] font-bold text-[#1a3a6b] leading-tight">
              Test Drive — {drive.booking_ref || `#${drive.id}`}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">Booked on {fmtDate(drive.created_at)}</p>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Status badge + dropdown */}
          <div className="relative" ref={menuRef}>
            <button onClick={() => setStatusMenu(p => !p)} disabled={updatingStatus}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold capitalize border transition-colors ${STATUS_STYLES[drive.status] || 'bg-gray-100 text-gray-500'}`}>
              {updatingStatus ? (
                <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
              )}
              {drive.status}
              <svg className="w-3 h-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </button>
            {statusMenu && (
              <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl border border-gray-100 shadow-xl z-30 overflow-hidden">
                {['scheduled','confirmed','pending','completed','cancelled','blocked'].map(s => (
                  <button key={s} onClick={() => updateStatus(s)}
                    className={`w-full text-left px-4 py-2.5 text-xs font-semibold capitalize hover:bg-gray-50 transition-colors ${drive.status === s ? 'text-[#1a3a6b] bg-[#e6f0fa]' : 'text-gray-600'}`}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Edit */}
          {isSuperAdmin && (
            <button onClick={openEdit}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
              </svg>
              Edit
            </button>
          )}

          {/* Delete */}
          {isSuperAdmin && (
            <button onClick={handleDelete}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-rose-200 rounded-lg text-xs font-bold text-rose-500 hover:bg-rose-50 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
              Delete
            </button>
          )}
        </div>
      </div>

      {/* ── Main grid ── */}
      <div className="grid grid-cols-3 gap-5">
        {/* Left column */}
        <div className="col-span-2 space-y-5">

          {/* Customer Info */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Customer</h3>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#e6f0fa] flex items-center justify-center shrink-0">
                <span className="text-lg font-bold text-[#1a3a6b]">{initials(drive.customer_name)}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-gray-900">{drive.customer_name || '—'}</p>
                <p className="text-sm text-gray-500 mt-0.5">{drive.phone || 'No phone'}</p>
              </div>
            </div>
          </div>

          {/* Schedule & Location */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Schedule & Location</h3>
            <div className="grid grid-cols-2 gap-5">
              <InfoRow icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
              } label="Date" value={fmtDate(drive.scheduled_at)} />
              <InfoRow icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
                </svg>
              } label="Time Slot" value={fmtTime(drive.scheduled_at)} />
              <InfoRow icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                </svg>
              } label="Location Type" value={drive.location_type || 'Showroom'} />
              <InfoRow icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
                </svg>
              } label="Dealership" value={drive.dealership || '—'} />
              {drive.colour && (
                <InfoRow icon={
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"/>
                  </svg>
                } label="Colour" value={drive.colour} />
              )}
              {drive.assigned_executive && (
                <InfoRow icon={
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
                  </svg>
                } label="Assigned Executive" value={drive.assigned_executive} />
              )}
            </div>
          </div>

          {/* Notes */}
          {drive.notes && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Notes</h3>
              <p className="text-sm text-gray-700 leading-relaxed">{drive.notes}</p>
            </div>
          )}
        </div>

        {/* Right column */}
        <div className="space-y-5">
          {/* Vehicle card */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            {vehicleImg ? (
              <img src={vehicleImg} alt={vehicleModel} className="w-full h-36 object-cover" />
            ) : (
              <div className="w-full h-36 bg-gradient-to-br from-slate-100 to-blue-50 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-10 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5"/>
                </svg>
              </div>
            )}
            <div className="p-4">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Vehicle</h3>
              <p className="text-sm font-bold text-gray-900 mb-3">{vehicleModel}</p>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Fuel Type</span>
                  <span className="font-semibold text-gray-700">{fuelType}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Transmission</span>
                  <span className="font-semibold text-gray-700">{transmission}</span>
                </div>
                {regNum !== '—' && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Reg. Number</span>
                    <span className="font-semibold text-gray-700">{regNum}</span>
                  </div>
                )}
                {year !== '—' && (
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Year</span>
                    <span className="font-semibold text-gray-700">{year}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Booking Meta */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Booking Info</h3>
            <div className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Booking Ref</span>
                <span className="font-bold text-[#1a3a6b]">{drive.booking_ref || `#${drive.id}`}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Created</span>
                <span className="font-semibold text-gray-700">{fmtDate(drive.created_at)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Status</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${STATUS_STYLES[drive.status] || 'bg-gray-100 text-gray-500'}`}>
                  {drive.status}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Edit Modal ── */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold">Edit Test Drive</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">{drive.booking_ref || `#${drive.id}`}</p>
              </div>
              <button onClick={() => setEditing(false)} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className={lbl}>Customer Name *</label>
                  <input type="text" value={eForm.customer_name} onChange={e => ef('customer_name')(e.target.value)} required className={inp} />
                </div>
                <div>
                  <label className={lbl}>Phone</label>
                  <input type="text" value={eForm.phone} onChange={e => ef('phone')(e.target.value)} placeholder="+91 XXXXX XXXXX" className={inp} />
                </div>
                <div>
                  <label className={lbl}>Status</label>
                  <Sel value={eForm.status} onChange={ef('status')}>
                    {['scheduled','confirmed','pending','completed','cancelled','blocked'].map(s => (
                      <option key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase()+s.slice(1)}</option>
                    ))}
                  </Sel>
                </div>
              </div>
              <div>
                <label className={lbl}>Scheduled Date & Time *</label>
                <input type="datetime-local" value={eForm.scheduled_at} onChange={e => ef('scheduled_at')(e.target.value)} required className={inp} />
              </div>
              <div>
                <label className={lbl}>Assigned Executive</label>
                <input type="text" value={eForm.assigned_executive} onChange={e => ef('assigned_executive')(e.target.value)} placeholder="Staff name" className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={lbl}>Location Type</label>
                  <Sel value={eForm.location_type} onChange={ef('location_type')}>
                    <option value="Showroom">Showroom</option>
                    <option value="Doorstep">Doorstep</option>
                  </Sel>
                </div>
                <div>
                  <label className={lbl}>Colour</label>
                  <input type="text" value={eForm.colour} onChange={e => ef('colour')(e.target.value)} placeholder="e.g. Arctic White" className={inp} />
                </div>
              </div>
              <div>
                <label className={lbl}>Dealership</label>
                <input type="text" value={eForm.dealership} onChange={e => ef('dealership')(e.target.value)} placeholder="e.g. QNL Motors - Main" className={inp} />
              </div>
              <div>
                <label className={lbl}>Notes</label>
                <textarea value={eForm.notes} onChange={e => ef('notes')(e.target.value)} rows={3} placeholder="Additional notes..." className={`${inp} resize-none`} />
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-50 pt-4">
                <button type="button" onClick={() => setEditing(false)}
                  className="px-4 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" disabled={eSaving}
                  className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-60">
                  {eSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-lg bg-[#e6f0fa] flex items-center justify-center shrink-0 text-[#1a3a6b]">
        {icon}
      </div>
      <div>
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{label}</p>
        <p className="text-xs font-semibold text-gray-800 mt-0.5">{value || '—'}</p>
      </div>
    </div>
  )
}
