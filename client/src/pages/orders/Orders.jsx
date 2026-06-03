import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

// Showroom-specific order statuses
const ORDER_STATUSES = [
  { value: 'pending',     label: 'Booking Pending' },
  { value: 'active',     label: 'Booking Confirmed' },
  { value: 'processing', label: 'PDI In Progress' },
  { value: 'completed',  label: 'Ready for Delivery' },
  { value: 'delivered',  label: 'Vehicle Delivered' },
  { value: 'cancelled',  label: 'Cancelled' },
  { value: 'blocked',    label: 'On Hold' },
]
const STATUS_OPTIONS = ['All Statuses', ...ORDER_STATUSES.map(s => s.value)]

function statusLabel(value) {
  return ORDER_STATUSES.find(s => s.value === value)?.label || (value ? value.charAt(0).toUpperCase() + value.slice(1) : '—')
}

function initials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

function StatusBadge({ status }) {
  const map = {
    pending:    'bg-amber-50  text-amber-700  border border-amber-200',
    active:     'bg-blue-50   text-blue-700   border border-blue-200',
    processing: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
    completed:  'bg-emerald-50 text-emerald-700 border border-emerald-200',
    delivered:  'bg-green-100  text-green-800  border border-green-200',
    cancelled:  'bg-rose-50   text-rose-700   border border-rose-200',
    blocked:    'bg-orange-50 text-orange-700 border border-orange-200',
  }
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${map[status] || 'bg-gray-100 text-gray-500 border border-gray-200'}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  )
}

function PaymentBadge({ status }) {
  if (status === 'completed' || status === 'paid') return <span className="text-xs font-bold text-gray-700">PAID</span>
  if (status === 'partial') return <span className="flex items-center gap-1 text-xs font-bold text-orange-500"><span className="w-1.5 h-1.5 rounded-full bg-orange-400 inline-block" />PARTIAL</span>
  return <span className="flex items-center gap-1 text-xs font-bold text-red-500"><span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block" />PENDING</span>
}

const PAGE_SIZE = 10

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [deleteId, setDeleteId] = useState(null)
  const [editOrder, setEditOrder] = useState(null)
  const [editStatus, setEditStatus] = useState('')
  const [editPayment, setEditPayment] = useState('')
  const [editAssignedStaff, setEditAssignedStaff] = useState('')
  const [saving, setSaving] = useState(false)
  const [verifyingId, setVerifyingId] = useState(null)
  const navigate = useNavigate()

  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canAct = ['Super Admin', 'Admin'].includes(currentUser.role)

  useEffect(() => { load() }, [])

  function load() {
    axios.get('/api/orders')
      .then(res => setOrders(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }

  const filtered = orders.filter(o => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      o.customer_name?.toLowerCase().includes(q) ||
      o.vehicle_model?.toLowerCase().includes(q) ||
      String(o.id).includes(q)
    const matchStatus = statusFilter === 'All Statuses' || o.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function fmt(date) {
    if (!date) return '—'
    return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  function openEdit(o, e) {
    e.stopPropagation()
    setEditOrder(o)
    setEditStatus(o.status)
    setEditPayment(o.payment_status || 'pending')
    setEditAssignedStaff(
      o.assigned_staff ||
      currentUser.name ||
      currentUser.email ||
      ''
    )
  }

  async function saveEdit() {
    if (!editOrder) return
    setSaving(true)
    try {
      const res = await axios.patch(`/api/orders/${editOrder.id}/status`, {
        status: editStatus,
        payment_status: editPayment,
        assigned_staff: editAssignedStaff || null,
      })
      setOrders(p => p.map(o => o.id === editOrder.id ? { ...o, ...res.data } : o))
      setEditOrder(null)
    } catch (err) { alert(err.response?.data?.error || 'Update failed') }
    finally { setSaving(false) }
  }

  async function handleVerify(o, e) {
    e.stopPropagation()
    if (!window.confirm(`Verify booking #ORD-${String(o.id).padStart(4,'0')}? This will confirm payment and send the vehicle to PDI inspection.`)) return
    setVerifyingId(o.id)
    try {
      const res = await axios.patch(`/api/orders/${o.id}/verify`)
      setOrders(p => p.map(x => x.id === o.id ? { ...x, ...res.data } : x))
    } catch (err) { alert(err.response?.data?.error || 'Verification failed') }
    finally { setVerifyingId(null) }
  }

  async function handleBlock(o, e) {
    e.stopPropagation()
    try {
      const res = await axios.patch(`/api/orders/${o.id}/block`)
      setOrders(p => p.map(x => x.id === o.id ? { ...x, status: res.data.status } : x))
    } catch (err) { alert(err.response?.data?.error || 'Block failed') }
  }

  async function handleCancel(o, e) {
    e.stopPropagation()
    if (!window.confirm(`Cancel order #ORD-${String(o.id).padStart(4,'0')}?`)) return
    try {
      const res = await axios.patch(`/api/orders/${o.id}/cancel`)
      setOrders(p => p.map(x => x.id === o.id ? { ...x, status: res.data.status } : x))
    } catch (err) { alert(err.response?.data?.error || 'Cancel failed') }
  }

  async function handleDelete(id) {
    try {
      await axios.delete(`/api/orders/${id}`)
      setOrders(p => p.filter(o => o.id !== id))
      setDeleteId(null)
    } catch (err) { alert(err.response?.data?.error || 'Delete failed') }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-[28px] font-bold text-[#1a3a6b]">Order Management</h2>
        <p className="text-sm text-gray-500 font-medium mt-0.5">Oversee and streamline your dealership's sales pipeline.</p>
      </div>

      {/* Search + Filter */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
        <div className="relative flex-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input type="text" placeholder="Search by Order ID, Customer, or Vehicle..."
            value={search} onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
        </div>
        <div className="relative">
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#1a3a6b] appearance-none pr-8 cursor-pointer">
            {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
          </select>
          <svg className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none fill-current" viewBox="0 0 20 20">
            <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
          </svg>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
            <p className="text-sm text-gray-500">Loading orders...</p>
          </div>
        ) : paginated.length === 0 ? (
          <div className="p-16 text-center">
            <p className="font-semibold text-gray-600 text-sm">No orders found</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="px-5 py-4">Order ID</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Vehicle</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Amount</th>
                  {canAct && <th className="px-5 py-4">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm text-gray-600">
                {paginated.map(o => (
                  <tr key={o.id}
                    className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                    onClick={() => navigate(`/orders/${o.id}`)}>
                    <td className="px-5 py-4">
                      <span className="font-bold text-[#1a3a6b] text-sm">#ORD-{String(o.id).padStart(4,'0')}</span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#e6f0fa] flex items-center justify-center flex-shrink-0">
                          <span className="text-[10px] font-bold text-[#1a3a6b]">{initials(o.customer_name)}</span>
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800 text-xs leading-tight">{o.customer_name}</p>
                          <p className="text-[10px] text-gray-400">{o.phone || '—'}</p>
                          {o.assigned_staff && (
                            <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[9px] font-bold">
                              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                              {o.assigned_staff}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        {o.vehicle_image_url ? (
                          <img src={o.vehicle_image_url} alt={o.vehicle_model}
                            className="w-14 h-10 object-cover rounded-lg border border-gray-100 shadow-sm shrink-0" />
                        ) : (
                          <div className="w-14 h-10 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
                            </svg>
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-semibold text-gray-800 leading-tight">{o.vehicle_model || 'Custom Order'}</p>
                          {o.registration_number && <p className="text-[10px] text-gray-400 mt-0.5">{o.registration_number}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-500">{fmt(o.created_at)}</td>
                    <td className="px-5 py-4">
                      <StatusBadge status={o.status} />
                      {o.current_department && (
                        <span className={`block mt-1 text-[9px] font-bold uppercase tracking-wider ${o.current_department === 'Verification' ? 'text-amber-600' : 'text-gray-400'}`}>
                          {o.current_department}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4"><PaymentBadge status={o.payment_status} /></td>
                    <td className="px-5 py-4 font-bold text-gray-900 text-sm">₹{parseFloat(o.amount||0).toLocaleString('en-IN')}</td>
                    {canAct && (
                    <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1">
                        {/* Verify booking */}
                        {o.current_department === 'Verification' && (
                          <button onClick={e => handleVerify(o, e)} disabled={verifyingId === o.id}
                            title="Verify booking"
                            className="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors disabled:opacity-60">
                            {verifyingId === o.id ? '...' : 'Verify'}
                          </button>
                        )}
                        {/* Edit */}
                        <button onClick={e => openEdit(o, e)} title="Edit"
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-[#1a3a6b] transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        {/* Block */}
                        <button onClick={e => handleBlock(o, e)} title={o.status === 'blocked' ? 'Unblock' : 'Block'}
                          className={`p-1.5 rounded-lg transition-colors ${o.status === 'blocked' ? 'bg-orange-50 text-orange-500' : 'text-gray-400 hover:bg-orange-50 hover:text-orange-500'}`}>
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                          </svg>
                        </button>
                        {/* Cancel */}
                        {o.status !== 'cancelled' && (
                          <button onClick={e => handleCancel(o, e)} title="Cancel order"
                            className="p-1.5 rounded-lg text-gray-400 hover:bg-yellow-50 hover:text-yellow-600 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                        {/* Delete */}
                        <button onClick={e => { e.stopPropagation(); setDeleteId(o.id) }} title="Delete"
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-rose-50 hover:text-rose-500 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && filtered.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-50 flex items-center justify-between">
            <p className="text-xs text-gray-400 font-medium">
              Showing {Math.min((page-1)*PAGE_SIZE+1, filtered.length)} to {Math.min(page*PAGE_SIZE, filtered.length)} of {filtered.length} orders
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
                className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-[#1a3a6b] disabled:opacity-30 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
              </button>
              {Array.from({length: Math.min(totalPages,5)},(_,i)=>i+1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${page===p ? 'bg-[#1a3a6b] text-white' : 'border border-gray-200 text-gray-500 hover:border-[#1a3a6b]'}`}>
                  {p}
                </button>
              ))}
              <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages}
                className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-[#1a3a6b] disabled:opacity-30 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white">Edit Order</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">#ORD-{String(editOrder.id).padStart(4,'0')} · {editOrder.customer_name}</p>
              </div>
              <button onClick={() => setEditOrder(null)} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Order Status</label>
                <select value={editStatus} onChange={e => setEditStatus(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none">
                  {ORDER_STATUSES.map(s =>
                    <option key={s.value} value={s.value}>{s.label}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Payment Status</label>
                <select value={editPayment} onChange={e => setEditPayment(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none">
                  {['pending','completed','partial','failed'].map(s =>
                    <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Assigned Staff (Sales Executive)</label>
                <div className="relative">
                  <svg className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  <input type="text" value={editAssignedStaff} readOnly
                    className="w-full bg-indigo-50 border border-indigo-100 rounded-lg pl-9 pr-3 py-2.5 text-xs font-bold text-indigo-700 cursor-default select-none" />
                </div>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setEditOrder(null)} className="flex-1 border border-gray-200 rounded-lg py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-50">Cancel</button>
                <button onClick={saveEdit} disabled={saving} className="flex-1 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg py-2.5 text-xs font-bold disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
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
            <h3 className="text-base font-bold text-gray-900">Delete Order?</h3>
            <p className="text-xs text-gray-400 mt-1.5 mb-5">This will permanently delete the order and its payment records.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)} className="flex-1 border border-gray-200 rounded-lg py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-50">Cancel</button>
              <button onClick={() => handleDelete(deleteId)} className="flex-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg py-2.5 text-xs font-bold">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
