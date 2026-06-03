import { useEffect, useState } from 'react'
import axios from 'axios'

const SERVICE_TYPES = ['Mechanical', 'Electrical', 'Software Update', 'Body Work', 'Tyre Service', 'Battery Service', 'Insurance Renewal', 'Pollution Check', 'General Service', 'Other']

const BLANK = { vehicle_id: '', service_type: 'Mechanical', service_date: '', next_service_date: '', odometer: '', cost: '', technician: '', notes: '' }

function Inp({ label, value, onChange, placeholder, type = 'text', required }) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">{label}</label>
      <input type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} required={required}
        className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
    </div>
  )
}

function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })
}

const SERVICE_COLOR = {
  'Mechanical':      'bg-blue-50 text-blue-700',
  'Electrical':      'bg-yellow-50 text-yellow-700',
  'Software Update': 'bg-violet-50 text-violet-700',
  'Battery Service': 'bg-emerald-50 text-emerald-700',
  'Insurance Renewal':'bg-orange-50 text-orange-700',
  'Pollution Check': 'bg-teal-50 text-teal-700',
}
const svcColor = t => SERVICE_COLOR[t] || 'bg-gray-100 text-gray-600'

export default function Maintenance() {
  const _cu = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canAct = ['Super Admin', 'Admin'].includes(_cu.role)
  const [records, setRecords]   = useState([])
  const [alerts, setAlerts]     = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading]   = useState(true)
  const [search, setSearch]     = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId]     = useState(null)
  const [form, setForm]         = useState(BLANK)
  const [saving, setSaving]     = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  useEffect(() => { load() }, [])

  function load() {
    setLoading(true)
    Promise.all([
      axios.get('/api/maintenance').catch(() => ({ data: [] })),
      axios.get('/api/maintenance/alerts').catch(() => ({ data: [] })),
      axios.get('/api/vehicles').catch(() => ({ data: [] })),
    ]).then(([r, a, v]) => {
      setRecords(r.data || [])
      setAlerts(a.data || [])
      setVehicles(v.data || [])
    }).finally(() => setLoading(false))
  }

  const s = f => v => setForm(p => ({ ...p, [f]: v }))

  function openAdd() { setEditId(null); setForm(BLANK); setShowModal(true) }
  function openEdit(r) {
    setEditId(r.id)
    setForm({
      vehicle_id: r.vehicle_id || '',
      service_type: r.service_type || 'Mechanical',
      service_date: r.service_date?.slice(0,10) || '',
      next_service_date: r.next_service_date?.slice(0,10) || '',
      odometer: r.odometer || '',
      cost: r.cost || '',
      technician: r.technician || '',
      notes: r.notes || '',
    })
    setShowModal(true)
  }
  function close() { setShowModal(false); setEditId(null); setForm(BLANK) }

  async function save(e) {
    e.preventDefault()
    if (!form.vehicle_id || !form.service_type) return alert('Vehicle and service type required')
    setSaving(true)
    try {
      if (editId) {
        const res = await axios.patch(`/api/maintenance/${editId}`, form)
        setRecords(p => p.map(r => r.id === editId ? { ...r, ...res.data } : r))
      } else {
        const res = await axios.post('/api/maintenance', form)
        setRecords(p => [res.data, ...p])
      }
      close()
    } catch (err) { alert(err.response?.data?.error || 'Save failed') }
    finally { setSaving(false) }
  }

  async function del(id) {
    try {
      await axios.delete(`/api/maintenance/${id}`)
      setRecords(p => p.filter(r => r.id !== id))
      setDeleteId(null)
    } catch (err) { alert(err.response?.data?.error || 'Delete failed') }
  }

  const filtered = records.filter(r => {
    const q = search.toLowerCase()
    return !q || r.vehicle_model?.toLowerCase().includes(q) || r.registration_number?.toLowerCase().includes(q) || r.service_type?.toLowerCase().includes(q) || r.technician?.toLowerCase().includes(q)
  })

  const isOverdue = d => d && new Date(d) < new Date()
  const isDueSoon = d => d && new Date(d) <= new Date(Date.now() + 7*86400000) && new Date(d) >= new Date()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[28px] font-bold text-[#1a3a6b]">Maintenance Tracking</h2>
          <p className="text-sm text-gray-500 font-medium mt-0.5">Service history, upcoming maintenance, and expense records.</p>
        </div>
        {canAct && (
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white text-sm font-semibold rounded-xl transition-colors shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
          Add Record
        </button>
        )}
      </div>

      {/* Upcoming alerts */}
      {alerts.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <h3 className="text-sm font-bold text-amber-700">Upcoming Maintenance Alerts ({alerts.length})</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {alerts.slice(0, 6).map(a => (
              <div key={a.id} className={`bg-white rounded-xl border px-4 py-3 ${isOverdue(a.next_service_date) ? 'border-rose-200' : isDueSoon(a.next_service_date) ? 'border-orange-200' : 'border-amber-100'}`}>
                <p className="text-xs font-bold text-gray-800">{a.vehicle_model}</p>
                <p className="text-[10px] text-gray-400 font-medium">{a.registration_number}</p>
                <div className="flex items-center justify-between mt-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${svcColor(a.service_type)}`}>{a.service_type}</span>
                  <span className={`text-[10px] font-bold ${isOverdue(a.next_service_date) ? 'text-rose-600' : isDueSoon(a.next_service_date) ? 'text-orange-600' : 'text-amber-600'}`}>
                    {isOverdue(a.next_service_date) ? 'Overdue' : fmtDate(a.next_service_date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3.5">
        <div className="relative max-w-sm">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input type="text" placeholder="Search by vehicle, technician, service type..." value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-50 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-800">Service History</h3>
          <span className="text-xs font-semibold text-gray-400">{filtered.length} records</span>
        </div>
        {loading ? (
          <div className="p-12 text-center"><div className="animate-spin rounded-full h-7 w-7 border-4 border-blue-500 border-t-transparent mx-auto" /></div>
        ) : filtered.length === 0 ? (
          <div className="p-14 text-center">
            <p className="text-sm font-semibold text-gray-500">No maintenance records found</p>
            <p className="text-xs text-gray-400 mt-1">Add the first maintenance record to get started.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
                  <th className="px-5 py-3.5">Vehicle</th>
                  <th className="px-5 py-3.5">Service Type</th>
                  <th className="px-5 py-3.5">Service Date</th>
                  <th className="px-5 py-3.5">Next Service</th>
                  <th className="px-5 py-3.5">Odometer</th>
                  <th className="px-5 py-3.5">Cost</th>
                  <th className="px-5 py-3.5">Technician</th>
                  <th className="px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-bold text-gray-800">{r.vehicle_model || '—'}</p>
                      <p className="text-[10px] text-gray-400">{r.registration_number || '—'}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold ${svcColor(r.service_type)}`}>{r.service_type}</span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">{fmtDate(r.service_date)}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-xs font-semibold ${isOverdue(r.next_service_date) ? 'text-rose-600' : isDueSoon(r.next_service_date) ? 'text-orange-500' : 'text-gray-500'}`}>
                        {fmtDate(r.next_service_date)}
                        {isOverdue(r.next_service_date) && <span className="ml-1 text-[9px] bg-rose-100 px-1 rounded">Overdue</span>}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">{r.odometer ? `${Number(r.odometer).toLocaleString()} km` : '—'}</td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-gray-700">{r.cost ? `₹${parseFloat(r.cost).toLocaleString('en-IN')}` : '—'}</td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">{r.technician || '—'}</td>
                    <td className="px-5 py-3.5">
                      {canAct && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEdit(r)} title="Edit"
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-[#1a3a6b] transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button onClick={() => setDeleteId(r.id)} title="Delete"
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-rose-50 hover:text-rose-500 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col">
            <div className="bg-[#1a3a6b] px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white">{editId ? 'Edit' : 'Add'} Maintenance Record</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">Vehicle service & maintenance details</p>
              </div>
              <button onClick={close} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <form onSubmit={save} className="p-6 overflow-y-auto space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Vehicle <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <select value={form.vehicle_id} onChange={e => s('vehicle_id')(e.target.value)} required
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                    <option value="">Select vehicle...</option>
                    {vehicles.map(v => <option key={v.id} value={v.id}>{v.model} {v.registration_number ? `· ${v.registration_number}` : ''}</option>)}
                  </select>
                  <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Service Type <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <select value={form.service_type} onChange={e => s('service_type')(e.target.value)} required
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                    {SERVICE_TYPES.map(t => <option key={t}>{t}</option>)}
                  </select>
                  <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Inp label="Service Date" type="date" value={form.service_date} onChange={s('service_date')} />
                <Inp label="Next Service Date" type="date" value={form.next_service_date} onChange={s('next_service_date')} />
                <Inp label="Odometer (km)" type="number" placeholder="e.g. 15000" value={form.odometer} onChange={s('odometer')} />
                <Inp label="Cost (₹)" type="number" placeholder="e.g. 5000" value={form.cost} onChange={s('cost')} />
              </div>
              <Inp label="Technician" placeholder="Technician name" value={form.technician} onChange={s('technician')} />
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Notes</label>
                <textarea value={form.notes} onChange={e => s('notes')(e.target.value)} rows={3} placeholder="Service notes..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] resize-none" />
              </div>
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={close} className="flex-1 border border-gray-200 rounded-lg py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg py-2.5 text-xs font-bold disabled:opacity-60">
                  {saving ? 'Saving...' : editId ? 'Update' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-80 p-6 text-center">
            <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </div>
            <h3 className="text-base font-bold text-gray-900">Delete Record?</h3>
            <p className="text-xs text-gray-400 mt-1.5 mb-5">This maintenance record will be permanently deleted.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 border border-gray-200 rounded-lg py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-50">Cancel</button>
              <button onClick={() => del(deleteId)} className="flex-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg py-2.5 text-xs font-bold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
