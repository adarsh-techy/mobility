import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

/* ─── helpers ─── */
function initials(name = '') { return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) }
function fmtDate(d) { if (!d) return '—'; return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) }
function fmtTime(d) { if (!d) return '—'; return new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }) }
function toLocalDT(d) {
  if (!d) return ''
  const dt = new Date(d)
  const pad = n => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${pad(dt.getMonth()+1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`
}

function StatusDot({ status }) {
  const map = {
    available:       'text-emerald-600 bg-emerald-50',
    booked:          'text-orange-500 bg-orange-50',
    'on test drive': 'text-orange-500 bg-orange-50',
    maintenance:     'text-rose-500 bg-rose-50',
    blocked:         'text-gray-500 bg-gray-100',
  }
  const label = { available: 'Available', booked: 'On Test Drive', maintenance: 'Maintenance', blocked: 'Blocked' }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${map[status] || 'text-gray-500 bg-gray-100'}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {label[status] || status}
    </span>
  )
}

function WorkflowBadge({ status }) {
  const map = {
    confirmed: 'bg-blue-100 text-blue-700',
    pending:   'bg-yellow-100 text-yellow-700',
    completed: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-rose-100 text-rose-700',
    scheduled: 'bg-indigo-100 text-indigo-700',
    blocked:   'bg-gray-200 text-gray-600',
  }
  return (
    <span className={`px-3 py-1 rounded-full text-[11px] font-bold capitalize ${map[status] || 'bg-gray-100 text-gray-500'}`}>
      {status}
    </span>
  )
}

const PAGE_SIZE = 5
const V_BLANK = { model: '', regNumber: '', type: 'SUV', price: '', year: '2026', fuelType: 'Petrol', transmission: 'Manual', engine: '', status: 'available' }

/* ─── Fleet Image Manager ─── */
function FleetImageManager({ vehicleId, images: initImages, onRefresh }) {
  const [images, setImages]       = useState(initImages)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  useState(() => { setImages(initImages) }, [initImages])

  async function handleUpload(files) {
    if (!files?.length) return
    setUploading(true)
    try {
      const fd = new FormData()
      Array.from(files).forEach(f => fd.append('images', f))
      const res = await axios.post(`/api/test-drives/fleet/${vehicleId}/images`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setImages(prev => [...prev, ...res.data])
      onRefresh()
    } catch (e) { alert(e.response?.data?.error || 'Upload failed') }
    finally { setUploading(false) }
  }

  async function setPrimary(imageId) {
    try {
      await axios.patch(`/api/test-drives/fleet/images/${imageId}/primary`)
      setImages(prev => prev.map(img => ({ ...img, is_primary: img.id === imageId })))
      onRefresh()
    } catch { alert('Failed to set primary') }
  }

  async function deleteImage(imageId) {
    if (!window.confirm('Delete this image?')) return
    try {
      await axios.delete(`/api/test-drives/fleet/images/${imageId}`)
      setImages(prev => prev.filter(img => img.id !== imageId))
      onRefresh()
    } catch { alert('Failed to delete') }
  }

  return (
    <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/30">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs font-bold text-gray-700">Vehicle Images <span className="text-gray-400 font-normal">({images.length})</span></p>
        <button onClick={() => fileRef.current?.click()} disabled={uploading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#1a3a6b] text-white hover:opacity-90 disabled:opacity-60 transition-opacity">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
          {uploading ? 'Uploading...' : 'Add Images'}
        </button>
        <input ref={fileRef} type="file" multiple accept="image/*" className="hidden" onChange={e => handleUpload(e.target.files)} />
      </div>
      {images.length === 0 ? (
        <p className="text-xs text-gray-400 italic">No images yet. Click "Add Images" to upload.</p>
      ) : (
        <div className="flex flex-wrap gap-3">
          {images.map(img => (
            <div key={img.id} className={`relative group rounded-xl overflow-hidden border-2 ${img.is_primary ? 'border-[#1a3a6b]' : 'border-gray-200'}`} style={{ width: 80, height: 60 }}>
              <img src={img.url} alt="" className="w-full h-full object-cover"/>
              {img.is_primary && (
                <div className="absolute top-0.5 left-0.5 bg-[#1a3a6b] text-white text-[8px] font-bold px-1 py-0.5 rounded">✓ Default</div>
              )}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                {!img.is_primary && (
                  <button onClick={() => setPrimary(img.id)} title="Set as default"
                    className="w-6 h-6 rounded-full bg-yellow-400 text-white flex items-center justify-center text-xs">★</button>
                )}
                <button onClick={() => deleteImage(img.id)} title="Delete"
                  className="w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center text-xs">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ─── Reusable select wrapper ─── */
function Sel({ value, onChange, children, className = '' }) {
  return (
    <div className="relative">
      <select value={value} onChange={e => onChange(e.target.value)}
        className={`w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer ${className}`}>
        {children}
      </select>
      <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
    </div>
  )
}

export default function TestDrives() {
  const navigate = useNavigate()
  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canManage  = ['Super Admin', 'Admin'].includes(currentUser.role)
  const isSuperAdmin = currentUser.role === 'Super Admin'

  const [drives, setDrives]             = useState([])
  const [fleet, setFleet]               = useState([])
  const [loading, setLoading]           = useState(true)
  const [fleetLoading, setFleetLoading] = useState(true)
  const [expandedId, setExpandedId]     = useState(null)
  const [page, setPage]                 = useState(1)
  const [search, setSearch]             = useState('')
  const [actionMenu, setActionMenu]     = useState(null)
  const menuRef = useRef(null)

  /* add vehicle */
  const [showAddVehicle, setShowAddVehicle] = useState(false)
  const [vForm, setVForm]   = useState(V_BLANK)
  const [vImages, setVImages] = useState([])
  const [vSaving, setVSaving] = useState(false)
  const vFileRef = useRef(null)

  /* edit test drive */
  const [editDrive, setEditDrive] = useState(null)
  const [eForm, setEForm]         = useState({})
  const [eSaving, setESaving]     = useState(false)

  /* edit fleet vehicle */
  const [editVehicle, setEditVehicle] = useState(null)
  const [evForm, setEvForm]           = useState(V_BLANK)
  const [evSaving, setEvSaving]       = useState(false)

  useEffect(() => { loadAll() }, [])
  useEffect(() => {
    function click(e) { if (menuRef.current && !menuRef.current.contains(e.target)) setActionMenu(null) }
    document.addEventListener('mousedown', click)
    return () => document.removeEventListener('mousedown', click)
  }, [])

  function loadAll() {
    setLoading(true); setFleetLoading(true)
    axios.get('/api/test-drives')
      .then(r => setDrives(r.data)).catch(console.error).finally(() => setLoading(false))
    axios.get('/api/test-drives/fleet')
      .then(r => setFleet(r.data))
      .catch(err => { console.error('Fleet load error:', err); setFleet([]) })
      .finally(() => setFleetLoading(false))
  }

  /* add vehicle helpers */
  function vf(field) { return val => setVForm(p => ({ ...p, [field]: val })) }
  function addVImages(files) {
    if (!files?.length) return
    setVImages(prev => [...prev, ...Array.from(files).map(file => ({ file, preview: URL.createObjectURL(file) }))])
  }

  async function handleAddVehicle(e) {
    e.preventDefault()
    if (!vForm.model) { alert('Model is required'); return }
    setVSaving(true)
    try {
      const fd = new FormData()
      fd.append('model', vForm.model)
      fd.append('registration_number', vForm.regNumber)
      fd.append('type', vForm.type)
      fd.append('price', parseFloat(vForm.price) || 0)
      fd.append('year', parseInt(vForm.year))
      fd.append('fuel_type', vForm.fuelType)
      fd.append('transmission', vForm.transmission)
      fd.append('engine', vForm.engine)
      fd.append('status', vForm.status)
      if (vImages.length > 0) fd.append('image', vImages[0].file)
      await axios.post('/api/test-drives/fleet', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setShowAddVehicle(false); setVForm(V_BLANK); setVImages([])
      loadAll()
    } catch (err) { alert(err.response?.data?.error || 'Failed to add vehicle') }
    finally { setVSaving(false) }
  }

  /* test drive actions */
  async function updateStatus(id, status) {
    try {
      const r = await axios.patch(`/api/test-drives/${id}/status`, { status })
      setDrives(p => p.map(d => d.id === id ? { ...d, ...r.data } : d))
    } catch(e) { alert(e.response?.data?.error || 'Failed') }
    setActionMenu(null)
  }

  async function deleteDrive(id) {
    if (!window.confirm('Delete this test drive request?')) return
    try {
      await axios.delete(`/api/test-drives/${id}`)
      setDrives(p => p.filter(d => d.id !== id))
    } catch(e) { alert(e.response?.data?.error || 'Failed') }
    setActionMenu(null)
  }

  function openEditDrive(d) {
    setEForm({
      customer_name:      d.customer_name || '',
      phone:              d.phone || '',
      scheduled_at:       toLocalDT(d.scheduled_at),
      assigned_executive: d.assigned_executive || '',
      notes:              d.notes || '',
      colour:             d.colour || '',
      location_type:      d.location_type || 'Showroom',
      dealership:         d.dealership || '',
      status:             d.status || 'scheduled',
    })
    setEditDrive(d)
    setActionMenu(null)
  }

  function ef(field) { return val => setEForm(p => ({ ...p, [field]: val })) }

  async function handleEditDrive(e) {
    e.preventDefault()
    setESaving(true)
    try {
      const r = await axios.patch(`/api/test-drives/${editDrive.id}`, eForm)
      setDrives(p => p.map(d => d.id === editDrive.id ? { ...d, ...r.data } : d))
      setEditDrive(null)
    } catch(err) { alert(err.response?.data?.error || 'Failed to update') }
    finally { setESaving(false) }
  }

  /* fleet vehicle actions */
  async function deleteFleetVehicle(id) {
    if (!window.confirm('Delete this fleet vehicle? All images will also be removed.')) return
    try {
      await axios.delete(`/api/test-drives/fleet/${id}`)
      setFleet(p => p.filter(v => v.id !== id))
    } catch(e) { alert(e.response?.data?.error || 'Failed to delete') }
  }

  async function toggleBlockVehicle(v) {
    const newStatus = v.status === 'blocked' ? 'available' : 'blocked'
    try {
      const r = await axios.patch(`/api/test-drives/fleet/${v.id}/status`, { status: newStatus })
      setFleet(p => p.map(fv => fv.id === v.id ? { ...fv, ...r.data, images: fv.images } : fv))
    } catch(e) { alert(e.response?.data?.error || 'Failed') }
  }

  function openEditVehicle(v) {
    setEvForm({
      model:        v.model || '',
      regNumber:    v.registration_number || '',
      type:         v.type || 'SUV',
      status:       v.status || 'available',
      price:        v.price || '',
      year:         v.year || '2026',
      fuelType:     v.fuel_type || 'Petrol',
      transmission: v.transmission || 'Manual',
      engine:       v.engine || '',
    })
    setEditVehicle(v)
  }

  function evf(field) { return val => setEvForm(p => ({ ...p, [field]: val })) }

  async function handleEditVehicle(e) {
    e.preventDefault()
    setEvSaving(true)
    try {
      const r = await axios.patch(`/api/test-drives/fleet/${editVehicle.id}`, {
        model:               evForm.model,
        registration_number: evForm.regNumber,
        type:                evForm.type,
        fuel_type:           evForm.fuelType,
        transmission:        evForm.transmission,
        engine:              evForm.engine,
        status:              evForm.status,
        year:                parseInt(evForm.year),
        price:               parseFloat(evForm.price) || 0,
      })
      setFleet(p => p.map(v => v.id === editVehicle.id ? { ...v, ...r.data, images: v.images } : v))
      setEditVehicle(null)
    } catch(err) { alert(err.response?.data?.error || 'Failed to update') }
    finally { setEvSaving(false) }
  }

  /* derived data */
  const filtered    = drives.filter(d => !search || d.customer_name?.toLowerCase().includes(search.toLowerCase()) || d.vehicle_model?.toLowerCase().includes(search.toLowerCase()))
  const totalPages  = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated   = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const stats       = {
    total:     drives.length,
    scheduled: drives.filter(d => ['scheduled','confirmed','pending'].includes(d.status)).length,
    completed: drives.filter(d => d.status === 'completed').length,
  }

  /* ── shared field style ── */
  const inp = 'w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]'
  const lbl = 'block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-[28px] font-bold text-[#1a3a6b]">Test Drive Management</h2>
        <p className="text-sm text-gray-500 mt-0.5">Manage vehicle availability and customer drive schedules.</p>
      </div>

      {/* ── LIVE VEHICLE TRACKING ── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
          <h3 className="text-sm font-bold text-gray-900">Live Vehicle Tracking</h3>
          <div className="flex items-center gap-3">
            <button onClick={loadAll}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#1a3a6b] hover:opacity-80 transition-opacity">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
            {canManage && (
              <button onClick={() => setShowAddVehicle(true)}
                className="bg-[#1a3a6b] text-white hover:bg-[#152e55] px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm">
                <span className="font-extrabold text-sm leading-none">+</span> Add Vehicle
              </button>
            )}
          </div>
        </div>

        {fleetLoading ? (
          <div className="p-8 text-center">
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-4 border-blue-500 border-t-transparent" />
          </div>
        ) : fleet.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-400">
            <p className="font-semibold text-gray-500">No fleet vehicles yet</p>
            <p className="text-xs mt-1">Click "+ Add Vehicle" to add a vehicle to the test drive fleet.</p>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-[2fr_1.5fr_1.5fr_1.5fr_2.5fr] px-6 py-3 bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
              <span>Vehicle</span><span>Variant</span><span>Yard Location</span><span>Status</span><span>Actions</span>
            </div>

            {fleet.map(v => (
              <div key={v.id}>
                <div className="grid grid-cols-[2fr_1.5fr_1.5fr_1.5fr_2.5fr] px-6 py-4 items-center border-b border-gray-50 hover:bg-gray-50/60 transition-colors">
                  {/* Vehicle */}
                  <div className="flex items-center gap-3">
                    {v.image_url ? (
                      <img src={v.image_url} alt={v.model} className="w-12 h-9 object-cover rounded-lg border border-gray-100" />
                    ) : (
                      <div className="w-12 h-9 bg-gray-100 rounded-lg flex items-center justify-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
                        </svg>
                      </div>
                    )}
                    <p className="text-xs font-bold text-gray-900 leading-tight">{v.model}</p>
                  </div>
                  {/* Variant */}
                  <span className="text-xs text-gray-500">{[v.fuel_type, v.transmission].filter(Boolean).join(' · ') || '—'}</span>
                  {/* Yard */}
                  <span className="text-xs text-gray-600 font-medium">{v.yard_name || 'Pipeline'}</span>
                  {/* Status */}
                  <StatusDot status={v.status} />
                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {/* View Location */}
                    <button onClick={() => setExpandedId(expandedId === v.id ? null : v.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${expandedId === v.id ? 'bg-[#1a3a6b] text-white' : 'border border-[#1a3a6b] text-[#1a3a6b] hover:bg-[#e6f0fa]'}`}>
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
                      </svg>
                      {expandedId === v.id ? 'Hide' : 'View'}
                    </button>
                    {/* Superadmin fleet controls */}
                    {isSuperAdmin && (
                      <>
                        <button onClick={() => openEditVehicle(v)} title="Edit vehicle"
                          className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:border-[#1a3a6b] hover:text-[#1a3a6b] transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                          </svg>
                        </button>
                        <button onClick={() => toggleBlockVehicle(v)} title={v.status === 'blocked' ? 'Unblock vehicle' : 'Block vehicle'}
                          className={`p-1.5 rounded-lg border transition-colors ${v.status === 'blocked' ? 'border-emerald-300 text-emerald-600 hover:bg-emerald-50' : 'border-orange-200 text-orange-500 hover:bg-orange-50'}`}>
                          {v.status === 'blocked' ? (
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
                            </svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
                            </svg>
                          )}
                        </button>
                        <button onClick={() => deleteFleetVehicle(v.id)} title="Delete vehicle"
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                          </svg>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Expanded map + insights panel */}
                {expandedId === v.id && (
                  <div className="border-b border-gray-100 bg-gray-50/50">
                    <div className="mx-6 my-4 rounded-xl overflow-hidden border border-gray-200 shadow-sm flex" style={{ height: 200 }}>
                      <div className="flex-1 relative bg-gradient-to-br from-slate-100 to-blue-50 flex items-end justify-start p-3">
                        <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 400 200">
                          <line x1="0" y1="60" x2="400" y2="60" stroke="#94a3b8" strokeWidth="6"/>
                          <line x1="0" y1="130" x2="400" y2="130" stroke="#94a3b8" strokeWidth="4"/>
                          <line x1="100" y1="0" x2="100" y2="200" stroke="#94a3b8" strokeWidth="4"/>
                          <line x1="250" y1="0" x2="250" y2="200" stroke="#94a3b8" strokeWidth="6"/>
                          <line x1="350" y1="0" x2="350" y2="200" stroke="#94a3b8" strokeWidth="3"/>
                          <rect x="110" y="70" width="130" height="55" fill="#e2e8f0" rx="4"/>
                          <rect x="260" y="70" width="80" height="55" fill="#e2e8f0" rx="4"/>
                          <rect x="110" y="140" width="60" height="40" fill="#e2e8f0" rx="4"/>
                        </svg>
                        <div className="absolute" style={{ left: '40%', top: '35%' }}>
                          <div className="bg-[#1a3a6b] text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-lg flex items-center gap-1">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                            Location
                          </div>
                        </div>
                      </div>
                      <div className="w-64 bg-white border-l border-gray-200 flex flex-col">
                        <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-gray-100">
                          <div className="flex items-center gap-1.5">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 text-[#1a3a6b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                            <span className="text-xs font-bold text-gray-900">Vehicle Insights</span>
                          </div>
                          <button onClick={() => setExpandedId(null)} className="text-gray-400 hover:text-gray-600">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                          </button>
                        </div>
                        <div className="px-4 py-3 flex-1 space-y-3">
                          <div>
                            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Current Yard</p>
                            <p className="text-xs font-bold text-gray-900">{v.yard_name || 'Central Distribution Yard, Kochi'}</p>
                            <p className="text-[10px] text-gray-400">{v.yard_location || 'Plot 45, MIDC Industrial Area'}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Fleet ID</p>
                              <p className="text-xs font-bold text-gray-900">{v.registration_number || 'N/A'}</p>
                            </div>
                            <div>
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">Distance</p>
                              <p className="text-xs font-bold text-gray-900">1.2 km away</p>
                            </div>
                          </div>
                          <p className="text-[10px] text-gray-400">⏱ Updated: 2 mins ago <span className="text-[#1a3a6b] font-semibold ml-1 cursor-pointer">Telematics History</span></p>
                        </div>
                        <div className="px-4 pb-3">
                          <button className="w-full py-2 rounded-lg border border-[#1a3a6b] text-[#1a3a6b] text-xs font-bold hover:bg-[#e6f0fa] transition-colors">Navigate to Yard</button>
                        </div>
                      </div>
                    </div>
                    <FleetImageManager vehicleId={v.id} images={v.images||[]} onRefresh={loadAll} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── RECENT TEST DRIVE REQUESTS ── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
          <h3 className="text-md font-bold text-blue-900">Recent Test Drive Requests</h3>
          <div className="relative">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
            </svg>
            <input type="text" placeholder="Search..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="bg-gray-50 border border-gray-200 rounded-lg pl-8 pr-3 py-2 text-xs font-medium text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] w-44" />
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-4 border-blue-500 border-t-transparent mb-2" />
            <p className="text-sm text-gray-400">Loading test drives...</p>
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p className="font-semibold text-gray-600 text-sm">No test drives found</p>
            <p className="text-xs mt-1">Try adjusting your search.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[1fr_2fr_2fr_1fr_1.5fr_1.2fr_0.6fr] px-6 py-3 bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
              <span>Schedule Date</span><span>Customer</span><span>Vehicle</span>
              <span>Time Slot</span><span>Assigned Executive</span><span>Workflow Status</span><span>Actions</span>
            </div>

            {paginated.map(d => (
              <div key={d.id} onClick={() => navigate(`/test-drives/${d.id}`)}
                className="grid grid-cols-[1fr_2fr_2fr_1fr_1.5fr_1.2fr_0.6fr] px-6 py-4 items-center border-b border-gray-50 hover:bg-[#f0f6ff] transition-colors text-sm cursor-pointer">
                <div className="text-xs text-gray-500 font-medium leading-snug">{fmtDate(d.scheduled_at)}</div>

                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#e6f0fa] flex items-center justify-center flex-shrink-0">
                    <span className="text-[10px] font-bold text-[#1a3a6b]">{initials(d.customer_name)}</span>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900 leading-tight">{d.customer_name}</p>
                    <p className="text-[10px] text-gray-400">{d.phone || '—'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {d.vehicle_image ? (
                    <img src={d.vehicle_image} alt={d.vehicle_model} className="w-12 h-8 object-cover rounded-lg border border-gray-100 flex-shrink-0" />
                  ) : (
                    <div className="w-12 h-8 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-4 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
                      </svg>
                    </div>
                  )}
                  <span className="text-xs font-medium text-gray-700 leading-tight">{d.vehicle_model || 'Custom'}</span>
                </div>

                <span className="text-xs font-bold text-[#1a3a6b]">{fmtTime(d.scheduled_at)}</span>

                {d.assigned_executive ? (
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-[9px] font-bold text-blue-700">{initials(d.assigned_executive)}</span>
                    </div>
                    <span className="text-xs text-gray-700 font-medium truncate">{d.assigned_executive}</span>
                  </div>
                ) : (
                  <span className="text-xs text-gray-300">Unassigned</span>
                )}

                <WorkflowBadge status={d.status} />

                {/* 3-dot action menu */}
                <div className="relative" ref={actionMenu === d.id ? menuRef : null} onClick={e => e.stopPropagation()}>
                  <button onClick={() => setActionMenu(actionMenu === d.id ? null : d.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
                    </svg>
                  </button>
                  {actionMenu === d.id && (
                    <div className="absolute right-0 mt-1 w-44 bg-white rounded-xl border border-gray-100 shadow-xl z-30 overflow-hidden">
                      {/* Edit — superadmin only */}
                      {isSuperAdmin && (
                        <>
                          <button onClick={() => openEditDrive(d)}
                            className="w-full text-left px-4 py-2.5 text-xs font-semibold text-[#1a3a6b] hover:bg-[#e6f0fa] transition-colors flex items-center gap-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                            </svg>
                            Edit Details
                          </button>
                          <div className="border-t border-gray-50" />
                        </>
                      )}
                      {/* Status updates */}
                      {['confirmed','pending','completed','cancelled'].map(s => (
                        <button key={s} onClick={() => updateStatus(d.id, s)}
                          className={`w-full text-left px-4 py-2.5 text-xs font-semibold capitalize hover:bg-gray-50 transition-colors ${d.status === s ? 'text-[#1a3a6b] bg-[#e6f0fa]' : 'text-gray-600'}`}>
                          Mark {s}
                        </button>
                      ))}
                      <div className="border-t border-gray-100" />
                      {/* Block — superadmin only */}
                      {isSuperAdmin && (
                        <button onClick={() => updateStatus(d.id, d.status === 'blocked' ? 'cancelled' : 'blocked')}
                          className={`w-full text-left px-4 py-2.5 text-xs font-semibold transition-colors flex items-center gap-2 ${d.status === 'blocked' ? 'text-emerald-600 hover:bg-emerald-50' : 'text-orange-500 hover:bg-orange-50'}`}>
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"/>
                          </svg>
                          {d.status === 'blocked' ? 'Unblock' : 'Block Request'}
                        </button>
                      )}
                      <div className="border-t border-gray-100" />
                      {/* Delete — superadmin only */}
                      {isSuperAdmin && (
                        <button onClick={() => deleteDrive(d.id)}
                          className="w-full text-left px-4 py-2.5 text-xs font-semibold text-rose-500 hover:bg-rose-50 transition-colors flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                          </svg>
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Pagination */}
            <div className="px-6 py-4 flex items-center justify-between border-t border-gray-50">
              <p className="text-xs text-gray-400 font-medium">
                Showing {Math.min((page-1)*PAGE_SIZE+1, filtered.length)} to {Math.min(page*PAGE_SIZE, filtered.length)} of {filtered.length} requests
              </p>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-[#1a3a6b] disabled:opacity-30 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
                </button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i+1).map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${page === p ? 'bg-[#1a3a6b] text-white' : 'border border-gray-200 text-gray-500 hover:border-[#1a3a6b]'}`}>
                    {p}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-[#1a3a6b] disabled:opacity-30 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── ADD VEHICLE MODAL ── */}
      {showAddVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold">Add Vehicle to Fleet</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">Vehicle added here only for test drives — not linked to Inventory.</p>
              </div>
              <button onClick={() => { setShowAddVehicle(false); setVForm(V_BLANK); setVImages([]) }} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleAddVehicle} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className={lbl}>Model *</label>
                <input type="text" placeholder="e.g. Tata Nexon EV" value={vForm.model} onChange={e => vf('model')(e.target.value)} required className={inp} />
              </div>
              <div>
                <label className={lbl}>Registration Number *</label>
                <input type="text" placeholder="e.g. KL-07-AB-1234" value={vForm.regNumber} onChange={e => vf('regNumber')(e.target.value)} required className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl}>Type</label><Sel value={vForm.type} onChange={vf('type')}>{['SUV','Sedan','Hatchback','Crossover','MPV','Truck','Van'].map(t=><option key={t}>{t}</option>)}</Sel></div>
                <div><label className={lbl}>Status</label><Sel value={vForm.status} onChange={vf('status')}><option value="available">Available</option><option value="booked">Booked</option><option value="blocked">Blocked</option></Sel></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl}>Price (₹)</label><input type="number" placeholder="e.g. 1500000" value={vForm.price} onChange={e => vf('price')(e.target.value)} min="0" className={inp} /></div>
                <div><label className={lbl}>Year</label><input type="number" placeholder="2026" value={vForm.year} onChange={e => vf('year')(e.target.value)} min="2000" max="2030" className={inp} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl}>Fuel Type</label><Sel value={vForm.fuelType} onChange={vf('fuelType')}>{['Petrol','Diesel','Electric','Hybrid','CNG'].map(f=><option key={f}>{f}</option>)}</Sel></div>
                <div><label className={lbl}>Transmission</label><Sel value={vForm.transmission} onChange={vf('transmission')}>{['Manual','Automatic','AMT','CVT','DCT'].map(t=><option key={t}>{t}</option>)}</Sel></div>
              </div>
              <div><label className={lbl}>Engine</label><input type="text" placeholder="e.g. 1.5L Petrol Turbo" value={vForm.engine} onChange={e => vf('engine')(e.target.value)} className={inp} /></div>
              <div>
                <label className={lbl}>Vehicle Photos (optional)</label>
                <div onClick={() => vFileRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center cursor-pointer hover:border-[#1a3a6b] transition-colors">
                  <p className="text-xs text-gray-400 font-medium">Click to upload images</p>
                  <p className="text-[10px] text-gray-300 mt-0.5">JPG, PNG, WEBP up to 8MB each</p>
                </div>
                <input ref={vFileRef} type="file" multiple accept="image/*" className="hidden" onChange={e => addVImages(e.target.files)} />
                {vImages.length > 0 && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {vImages.map((img, i) => (
                      <div key={i} className="relative group">
                        <img src={img.preview} alt="" className="w-14 h-10 object-cover rounded-lg border border-gray-200" />
                        <button type="button" onClick={() => setVImages(p => p.filter((_, idx) => idx !== i))}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-50 pt-4">
                <button type="button" onClick={() => { setShowAddVehicle(false); setVForm(V_BLANK); setVImages([]) }}
                  className="px-4 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" disabled={vSaving}
                  className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-60">
                  {vSaving ? 'Saving...' : 'Add to Fleet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT TEST DRIVE MODAL ── */}
      {editDrive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold">Edit Test Drive</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">Booking Ref: {editDrive.booking_ref || `#${editDrive.id}`}</p>
              </div>
              <button onClick={() => setEditDrive(null)} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleEditDrive} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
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
                <textarea value={eForm.notes} onChange={e => ef('notes')(e.target.value)} rows={3} placeholder="Any additional notes..." className={`${inp} resize-none`} />
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-50 pt-4">
                <button type="button" onClick={() => setEditDrive(null)}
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

      {/* ── EDIT FLEET VEHICLE MODAL ── */}
      {editVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold">Edit Fleet Vehicle</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">{editVehicle.registration_number || 'No registration'}</p>
              </div>
              <button onClick={() => setEditVehicle(null)} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleEditVehicle} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div>
                <label className={lbl}>Model *</label>
                <input type="text" value={evForm.model} onChange={e => evf('model')(e.target.value)} required placeholder="e.g. Tata Nexon EV" className={inp} />
              </div>
              <div>
                <label className={lbl}>Registration Number</label>
                <input type="text" value={evForm.regNumber} onChange={e => evf('regNumber')(e.target.value)} placeholder="e.g. KL-07-AB-1234" className={inp} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl}>Type</label><Sel value={evForm.type} onChange={evf('type')}>{['SUV','Sedan','Hatchback','Crossover','MPV','Truck','Van'].map(t=><option key={t}>{t}</option>)}</Sel></div>
                <div><label className={lbl}>Status</label><Sel value={evForm.status} onChange={evf('status')}><option value="available">Available</option><option value="booked">Booked</option><option value="blocked">Blocked</option><option value="maintenance">Maintenance</option></Sel></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl}>Price (₹)</label><input type="number" value={evForm.price} onChange={e => evf('price')(e.target.value)} min="0" className={inp} /></div>
                <div><label className={lbl}>Year</label><input type="number" value={evForm.year} onChange={e => evf('year')(e.target.value)} min="2000" max="2030" className={inp} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={lbl}>Fuel Type</label><Sel value={evForm.fuelType} onChange={evf('fuelType')}>{['Petrol','Diesel','Electric','Hybrid','CNG'].map(f=><option key={f}>{f}</option>)}</Sel></div>
                <div><label className={lbl}>Transmission</label><Sel value={evForm.transmission} onChange={evf('transmission')}>{['Manual','Automatic','AMT','CVT','DCT'].map(t=><option key={t}>{t}</option>)}</Sel></div>
              </div>
              <div><label className={lbl}>Engine</label><input type="text" value={evForm.engine} onChange={e => evf('engine')(e.target.value)} placeholder="e.g. 1.5L Petrol Turbo" className={inp} /></div>
              <div className="flex justify-end gap-3 border-t border-gray-50 pt-4">
                <button type="button" onClick={() => setEditVehicle(null)}
                  className="px-4 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-lg text-xs font-bold transition-colors">Cancel</button>
                <button type="submit" disabled={evSaving}
                  className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-60">
                  {evSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
