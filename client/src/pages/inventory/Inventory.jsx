import { useEffect, useState, useRef } from 'react'
import axios from 'axios'

const BLANK = { model: '', regNumber: '', type: 'SUV', price: '', year: '2026', fuelType: 'Petrol', transmission: 'Manual', engine: '1.5L Petrol', color: '', status: 'available' }

const statusStyle = s =>
  s === 'available' ? 'bg-emerald-50 text-emerald-700' :
  s === 'booked'    ? 'bg-indigo-50 text-indigo-700' :
  s === 'blocked'   ? 'bg-rose-50 text-rose-600' : 'bg-gray-100 text-gray-500'

function Sel({ label, value, onChange, options }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">{label}</label>
      <div className="relative">
        <select value={value} onChange={e => onChange(e.target.value)}
          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
          {options.map(o => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}
        </select>
        <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
      </div>
    </div>
  )
}

function Inp({ label, value, onChange, placeholder, type = 'text', required }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">{label}</label>
      <input type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} required={required}
        className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
    </div>
  )
}

export default function Inventory() {
  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canManage = ['Super Admin', 'Admin'].includes(currentUser.role)
  const [vehicles, setVehicles] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(BLANK)
  const [colorGroups, setColorGroups] = useState([])     // [{id, color, files:[{file,preview}], primaryIdx}]
  const [pendingColor, setPendingColor] = useState('')
  const [showColorInput, setShowColorInput] = useState(false)
  const [activeGroupId, setActiveGroupId] = useState(null)
  const [existingImages, setExistingImages] = useState([]) // saved images from DB
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState(null)
  const groupFileRef = useRef(null)

  useEffect(() => { load() }, [])

  function load() {
    setLoading(true)
    axios.get('/api/vehicles').then(r => setVehicles(r.data)).catch(console.error).finally(() => setLoading(false))
  }

  const s = f => v => setForm(p => ({ ...p, [f]: v }))

  const resetColorGroups = () => { setColorGroups([]); setPendingColor(''); setShowColorInput(false); setActiveGroupId(null) }

  function openAdd() { setEditingId(null); setForm(BLANK); resetColorGroups(); setExistingImages([]); setShowModal(true) }
  async function openEdit(v) {
    setEditingId(v.id)
    setForm({ model: v.model||'', regNumber: v.registration_number||'', type: v.type||'SUV', price: v.price||'', year: v.year||'2026', fuelType: v.fuel_type||'Petrol', transmission: v.transmission||'Manual', engine: v.engine||'', color: v.color||'', status: v.status||'available' })
    resetColorGroups()
    try { const r = await axios.get(`/api/vehicles/${v.id}`); setExistingImages(r.data.images || []) }
    catch { setExistingImages([]) }
    setShowModal(true)
  }
  function close() { setShowModal(false); setEditingId(null); setForm(BLANK); resetColorGroups(); setExistingImages([]) }

  // Color group helpers
  function confirmColor() {
    if (!pendingColor.trim()) return
    const id = Date.now()
    setColorGroups(prev => [...prev, { id, color: pendingColor.trim(), files: [], primaryIdx: 0 }])
    setPendingColor(''); setShowColorInput(false); setActiveGroupId(id)
    setTimeout(() => groupFileRef.current?.click(), 60)
  }
  function addFilesToGroup(groupId, files) {
    const newFiles = Array.from(files).map(f => ({ file: f, preview: URL.createObjectURL(f) }))
    setColorGroups(prev => prev.map(g => g.id === groupId ? { ...g, files: [...g.files, ...newFiles] } : g))
  }
  function removeFileFromGroup(groupId, idx) {
    setColorGroups(prev => prev.map(g => {
      if (g.id !== groupId) return g
      const files = g.files.filter((_, i) => i !== idx)
      return { ...g, files, primaryIdx: Math.min(g.primaryIdx, Math.max(0, files.length - 1)) }
    }))
  }
  function setPrimaryInGroup(groupId, idx) {
    setColorGroups(prev => prev.map(g => g.id === groupId ? { ...g, primaryIdx: idx } : g))
  }
  function removeColorGroup(groupId) { setColorGroups(prev => prev.filter(g => g.id !== groupId)) }

  // Existing image management (edit mode — immediate API calls)
  async function removeExistingImage(imgId) {
    try {
      const imgs = await axios.delete(`/api/vehicles/${editingId}/images/${imgId}`)
      setExistingImages(imgs.data)
      // Update table thumbnail if primary changed
      const newPrimary = imgs.data.find(i => i.is_primary)?.url || imgs.data[0]?.url || null
      setVehicles(p => p.map(v => v.id === editingId ? { ...v, image_url: newPrimary } : v))
    } catch (err) { alert(err.response?.data?.error || 'Delete failed') }
  }

  async function setPrimaryExisting(imgId) {
    try {
      const r = await axios.patch(`/api/vehicles/${editingId}/images/${imgId}/primary`)
      setExistingImages(r.data.images)
      setVehicles(p => p.map(v => v.id === editingId ? { ...v, image_url: r.data.primaryUrl } : v))
    } catch (err) { alert(err.response?.data?.error || 'Failed') }
  }

  async function submit(e) {
    e.preventDefault()
    if (!form.model || !form.regNumber || !form.price) { alert('Fill Model, Reg Number & Price'); return }
    setSaving(true)
    try {
      if (editingId) {
        const res = await axios.put(`/api/vehicles/${editingId}`, { model: form.model, type: form.type, status: form.status, price: parseFloat(form.price), year: parseInt(form.year), fuel_type: form.fuelType, transmission: form.transmission, engine: form.engine, color: colorGroups[0]?.color || form.color })
        const hasNew = colorGroups.some(g => g.files.length > 0)
        if (hasNew) {
          const fd2 = new FormData(); const cols = []
          colorGroups.forEach(g => g.files.forEach(({ file }) => { fd2.append('images', file); cols.push(g.color) }))
          fd2.append('imageColors', JSON.stringify(cols))
          await axios.post(`/api/vehicles/${editingId}/images`, fd2, { headers: { 'Content-Type': 'multipart/form-data' } })
        }
        setVehicles(p => p.map(v => v.id === editingId ? { ...v, ...res.data } : v))
      } else {
        const fd = new FormData()
        Object.entries({ model: form.model, registration_number: form.regNumber, type: form.type, price: parseFloat(form.price), year: parseInt(form.year), fuel_type: form.fuelType, transmission: form.transmission, engine: form.engine, color: colorGroups[0]?.color || form.color, status: form.status }).forEach(([k, v]) => fd.append(k, v))
        const cols = []; let pi = 0; let cnt = 0
        colorGroups.forEach((g, gi) => g.files.forEach(({ file }, fi) => {
          fd.append('images', file); cols.push(g.color)
          if (gi === 0 && fi === g.primaryIdx) pi = cnt
          cnt++
        }))
        fd.append('imageColors', JSON.stringify(cols))
        fd.append('primaryIndex', pi)
        const res = await axios.post('/api/vehicles', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        setVehicles(p => [res.data, ...p])
      }
      close()
    } catch (err) { alert(err.response?.data?.error || 'Failed') } finally { setSaving(false) }
  }

  async function del(id) {
    try { await axios.delete(`/api/vehicles/${id}`); setVehicles(p => p.filter(v => v.id !== id)); setDeleteId(null) }
    catch (err) { alert(err.response?.data?.error || 'Delete failed') }
  }

  async function toggleBlock(v) {
    const ns = v.status === 'blocked' ? 'available' : 'blocked'
    try { const res = await axios.put(`/api/vehicles/${v.id}`, { status: ns }); setVehicles(p => p.map(x => x.id === v.id ? { ...x, status: res.data.status } : x)) }
    catch (err) { alert(err.response?.data?.error || 'Failed') }
  }

  const filtered = vehicles.filter(v =>
    v.model?.toLowerCase().includes(search.toLowerCase()) ||
    v.registration_number?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 relative">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-[28px] font-bold text-[#1a3a6b]">Vehicle Inventory</h2>
          <p className="text-sm text-gray-500 font-medium">Monitor showroom stock, booking statuses, and specifications.</p>
        </div>
        {canManage && (
          <button onClick={openAdd} className="bg-[#e6f0fa] text-[#1a3a6b] hover:bg-[#d0e5f7] px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm">
            <span className="text-sm font-extrabold">+</span> Add Vehicle
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Inventory Stock', val: vehicles.length, valClass: 'text-gray-900' },
          { label: 'Available for Sale', val: vehicles.filter(v => v.status === 'available').length, valClass: 'text-emerald-600' },
          { label: 'Reserved / Booked', val: vehicles.filter(v => v.status === 'booked').length, valClass: 'text-indigo-600' },
        ].map(stat => (
          <div key={stat.label} className="bg-white p-5 rounded-xl border border-gray-100 flex items-center justify-between shadow-sm">
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{stat.label}</p>
              <p className={`text-2xl font-extrabold mt-1 ${stat.valClass}`}>{stat.val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Color Stock Breakdown */}
      {(() => {
        const colorCounts = vehicles.reduce((acc, v) => {
          const c = v.color ? v.color.trim() : null
          if (c) acc[c] = (acc[c] || 0) + 1
          return acc
        }, {})
        const entries = Object.entries(colorCounts)
        if (!entries.length) return null
        return (
          <div className="bg-white px-5 py-4 rounded-xl border border-gray-100 shadow-sm flex items-center gap-3 flex-wrap">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider shrink-0">Color Stock</span>
            <div className="flex items-center gap-3 flex-wrap">
              {entries.map(([color, count]) => (
                <div key={color} className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full border border-gray-200 shrink-0" style={{ backgroundColor: color.toLowerCase() }} />
                  <span className="text-xs font-semibold text-gray-700 capitalize">{color}</span>
                  <span className="text-xs font-extrabold text-gray-900">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )
      })()}

      {/* Search */}
      <div className="bg-white rounded-xl border border-gray-100 p-4 flex items-center shadow-sm">
        <div className="relative flex-1 max-w-md">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input type="text" placeholder="Search by vehicle model or reg number..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
            <p className="text-sm text-gray-500">Loading inventory...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center text-gray-400">
            <p className="font-semibold text-gray-600 text-sm">No vehicles found</p>
            <p className="text-xs mt-1">Try adjusting your search or add a new vehicle.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="px-5 py-4">Photo</th>
                  <th className="px-5 py-4">Reg Number</th>
                  <th className="px-5 py-4">Model</th>
                  <th className="px-5 py-4">Type</th>
                  <th className="px-5 py-4">Color</th>
                  <th className="px-5 py-4">Specs</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Added By</th>
                  <th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm text-gray-600">
                {filtered.map(v => (
                  <tr key={v.id} className="hover:bg-gray-50/70 transition-colors">
                    {/* Photo */}
                    <td className="px-5 py-3">
                      {v.image_url ? (
                        <img src={v.image_url} alt={v.model} className="w-16 h-11 object-cover rounded-lg border border-gray-100 shadow-sm" />
                      ) : (
                        <div className="w-16 h-11 bg-gray-100 rounded-lg flex items-center justify-center">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
                          </svg>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 font-semibold text-gray-800 text-xs">{v.registration_number || 'N/A'}</td>
                    <td className="px-5 py-4 font-bold text-gray-900 text-xs">{v.model}</td>
                    <td className="px-5 py-4 capitalize text-gray-500 text-xs">{v.type || 'SUV'}</td>
                    <td className="px-5 py-4">
                      {v.color ? (
                        <div className="flex items-center gap-1.5">
                          <span className="w-3 h-3 rounded-full border border-gray-200 shrink-0" style={{ backgroundColor: v.color.toLowerCase() }} />
                          <span className="text-xs text-gray-600 capitalize">{v.color}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-col text-[11px] text-gray-400 leading-snug">
                        <span>{v.engine || '—'}</span>
                        <span>{v.transmission} · {v.fuel_type}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-bold text-gray-900 text-xs">₹{parseFloat(v.price || 0).toLocaleString('en-IN')}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold capitalize ${statusStyle(v.status)}`}>
                        {v.status}
                      </span>
                    </td>
                    {/* Added By */}
                    <td className="px-5 py-4">
                      {v.added_by_name ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-[#e6f0fa] flex items-center justify-center flex-shrink-0">
                            <span className="text-[9px] font-bold text-[#1a3a6b]">{v.added_by_name[0]?.toUpperCase()}</span>
                          </div>
                          <span className="text-[11px] font-semibold text-gray-700 truncate max-w-[90px]">{v.added_by_name}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-gray-300">—</span>
                      )}
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        {canManage && (
                          <button onClick={() => openEdit(v)} title="Edit"
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-[#1a3a6b] transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                          </button>
                        )}
                        <button onClick={() => toggleBlock(v)} title={v.status === 'blocked' ? 'Unblock' : 'Block'}
                          className={`p-1.5 rounded-lg transition-colors ${v.status === 'blocked' ? 'bg-rose-50 text-rose-500' : 'text-gray-400 hover:bg-amber-50 hover:text-amber-500'}`}>
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                          </svg>
                        </button>
                        {canManage && (
                          <button onClick={() => setDeleteId(v.id)} title="Delete"
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-rose-50 hover:text-rose-500 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-80 p-6 text-center">
            <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <h3 className="text-base font-bold text-gray-900">Delete Vehicle?</h3>
            <p className="text-xs text-gray-400 mt-1.5 mb-5">This is permanent and cannot be undone.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 border border-gray-200 rounded-lg py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-50">Cancel</button>
              <button onClick={() => del(deleteId)} className="flex-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg py-2.5 text-xs font-bold">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white">{editingId ? 'Edit Vehicle' : 'Add Vehicle to Inventory'}</h3>
                <p className="text-[10px] text-blue-200 mt-0.5 uppercase tracking-wider">{editingId ? 'Update stock details.' : 'Register new stock.'}</p>
              </div>
              <button onClick={close} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={submit} className="p-5 space-y-3.5 max-h-[76vh] overflow-y-auto">
              {/* ── Image Management (Color-Grouped) ── */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Vehicle Photos <span className="text-gray-300 normal-case font-normal">— choose color first, then add photos</span>
                  </label>
                </div>

                {/* EXISTING images grouped by color */}
                {editingId && existingImages.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {Object.entries(existingImages.reduce((acc, img) => {
                      const c = img.color || 'Other'; if (!acc[c]) acc[c] = []; acc[c].push(img); return acc
                    }, {})).map(([color, imgs]) => (
                      <div key={color} className="border border-gray-100 rounded-lg p-2.5 bg-gray-50/60">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="w-3 h-3 rounded-full border border-gray-300 shrink-0" style={{ backgroundColor: color.toLowerCase() }} />
                          <span className="text-[11px] font-bold text-gray-700 capitalize">{color}</span>
                          <span className="text-[9px] text-gray-400 ml-auto">{imgs.length} photo{imgs.length !== 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {imgs.map(img => (
                            <div key={img.id} className={`relative rounded-lg overflow-hidden border-2 ${img.is_primary ? 'border-yellow-400 shadow-sm' : 'border-gray-200'}`} style={{ width: 72, height: 54 }}>
                              <img src={img.url} alt="" className="w-full h-full object-cover" />
                              <button type="button" onClick={() => setPrimaryExisting(img.id)}
                                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] shadow ${img.is_primary ? 'bg-yellow-400 text-white' : 'bg-black/40 text-white/70 hover:bg-yellow-400'}`}>★</button>
                              <button type="button" onClick={() => removeExistingImage(img.id)}
                                className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/50 text-white flex items-center justify-center text-[9px] hover:bg-rose-500">✕</button>
                              {img.is_primary && <div className="absolute bottom-0 inset-x-0 bg-yellow-400/90 text-[7px] font-bold text-white text-center py-0.5">PRIMARY</div>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* NEW color groups */}
                {colorGroups.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {colorGroups.map(group => (
                      <div key={group.id} className="border border-blue-100 bg-blue-50/50 rounded-lg p-2.5">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="w-3 h-3 rounded-full border border-gray-300 shrink-0" style={{ backgroundColor: group.color.toLowerCase() }} />
                          <span className="text-[11px] font-bold text-[#1a3a6b] capitalize">{group.color}</span>
                          <span className="text-[9px] font-semibold text-blue-400 uppercase tracking-wider ml-0.5">new</span>
                          <button type="button" onClick={() => removeColorGroup(group.id)} className="ml-auto text-gray-300 hover:text-rose-400 text-xs leading-none">✕</button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {group.files.map((f, idx) => (
                            <div key={idx} className={`relative rounded-lg overflow-hidden border-2 ${group.primaryIdx === idx ? 'border-yellow-400 shadow-sm' : 'border-blue-200'}`} style={{ width: 72, height: 54 }}>
                              <img src={f.preview} alt="" className="w-full h-full object-cover" />
                              <button type="button" onClick={() => setPrimaryInGroup(group.id, idx)}
                                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] shadow ${group.primaryIdx === idx ? 'bg-yellow-400 text-white' : 'bg-black/40 text-white/70 hover:bg-yellow-400'}`}>★</button>
                              <button type="button" onClick={() => removeFileFromGroup(group.id, idx)}
                                className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/50 text-white flex items-center justify-center text-[9px] hover:bg-rose-500">✕</button>
                              {group.primaryIdx === idx && <div className="absolute bottom-0 inset-x-0 bg-yellow-400/90 text-[7px] font-bold text-white text-center py-0.5">PRIMARY</div>}
                            </div>
                          ))}
                          <button type="button" onClick={() => { setActiveGroupId(group.id); setTimeout(() => groupFileRef.current?.click(), 40) }}
                            className="w-[72px] h-[54px] rounded-lg border-2 border-dashed border-blue-200 hover:border-[#1a3a6b] flex flex-col items-center justify-center text-blue-300 hover:text-[#1a3a6b] transition-colors gap-0.5">
                            <span className="text-base leading-none font-light">+</span>
                            <span className="text-[9px] font-semibold">Add</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Color Input */}
                {showColorInput ? (
                  <div className="flex items-center gap-2 p-2.5 border border-blue-200 bg-blue-50/40 rounded-lg">
                    <span className="text-[10px] font-bold text-gray-500 shrink-0">Color:</span>
                    <input autoFocus value={pendingColor} onChange={e => setPendingColor(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); confirmColor() } if (e.key === 'Escape') { setShowColorInput(false); setPendingColor('') } }}
                      placeholder="e.g. White, Red, Pearl Black"
                      className="flex-1 text-xs bg-white border border-gray-200 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#1a3a6b]" />
                    <button type="button" onClick={confirmColor}
                      className="px-3 py-1.5 bg-[#1a3a6b] text-white text-[10px] font-bold rounded-md hover:bg-[#152e55] disabled:opacity-40"
                      disabled={!pendingColor.trim()}>Add</button>
                    <button type="button" onClick={() => { setShowColorInput(false); setPendingColor('') }}
                      className="text-gray-300 hover:text-gray-500 text-xs">✕</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setShowColorInput(true)}
                    className="w-full py-3 rounded-xl border-2 border-dashed border-gray-200 hover:border-[#1a3a6b] text-gray-400 hover:text-[#1a3a6b] transition-colors flex items-center justify-center gap-2 text-xs font-semibold">
                    <span className="text-base leading-none">+</span> Add Color Variant
                  </button>
                )}

                <input ref={groupFileRef} type="file" accept="image/*" multiple className="hidden"
                  onChange={e => { if (activeGroupId) { addFilesToGroup(activeGroupId, e.target.files); e.target.value = '' } }} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Inp label="Vehicle Model" placeholder="e.g. Tata Nexon EV" value={form.model} onChange={s('model')} required />
                <Inp label="Reg Plate" placeholder="e.g. KL-07-CD-9988" value={form.regNumber} onChange={s('regNumber')} required />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Sel label="Type" value={form.type} onChange={s('type')} options={['SUV','Electric','Hatchback','Sedan']} />
                <Inp label="Price (₹)" placeholder="1450000" type="number" value={form.price} onChange={s('price')} required />
                <Inp label="Year" placeholder="2026" type="number" value={form.year} onChange={s('year')} required />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Sel label="Fuel" value={form.fuelType} onChange={s('fuelType')} options={['Petrol','Diesel','Electric','Hybrid']} />
                <Sel label="Transmission" value={form.transmission} onChange={s('transmission')} options={['Manual','Automatic']} />
                <Inp label="Engine" placeholder="1.2L Turbo" value={form.engine} onChange={s('engine')} required />
              </div>
              <Sel label="Status" value={form.status} onChange={s('status')}
                options={[{v:'available',l:'Available'},{v:'booked',l:'Booked'},{v:'blocked',l:'Blocked'}]} />

              <div className="flex justify-end gap-3 pt-2 border-t border-gray-100 mt-1">
                <button type="button" onClick={close} className="px-4 py-2.5 border border-gray-200 rounded-lg text-xs font-bold text-gray-500 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold disabled:opacity-60">
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
