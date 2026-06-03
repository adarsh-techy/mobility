import { useEffect, useState } from 'react'
import axios from 'axios'

function timeAgo(date) {
  if (!date) return '—'
  const diff = Date.now() - new Date(date).getTime()
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h ago`
  if (h > 0)  return `${h}h ${m}m ago`
  return `${m}m ago`
}
function hoursAgo(date) {
  if (!date) return 0
  return Math.floor((Date.now() - new Date(date).getTime()) / 3600000)
}
function fmtDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
function fmtDateTime(d) {
  if (!d) return '—'
  return new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true })
}
function initials(name) {
  if (!name) return '?'
  return name.trim().split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
}

const AVATAR_COLORS = [
  'bg-blue-600', 'bg-purple-600', 'bg-emerald-600',
  'bg-amber-600', 'bg-rose-600', 'bg-indigo-600',
]
function avatarColor(name) {
  let h = 0
  for (let i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xffff
  return AVATAR_COLORS[h % AVATAR_COLORS.length]
}

const DEPT_COLOR = {
  Verification: 'bg-yellow-50 text-yellow-700 border-yellow-100',
  PDI:          'bg-blue-50 text-blue-700 border-blue-100',
  Accessories:  'bg-purple-50 text-purple-700 border-purple-100',
  Accounts:     'bg-indigo-50 text-indigo-700 border-indigo-100',
  Delivery:     'bg-emerald-50 text-emerald-700 border-emerald-100',
}
function DeptBadge({ dept }) {
  if (!dept) return <span className="text-xs text-gray-400">—</span>
  return (
    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${DEPT_COLOR[dept] || 'bg-gray-100 text-gray-500 border-gray-200'}`}>
      {dept}
    </span>
  )
}

const STATUS_COLOR = {
  pending:   'bg-yellow-50 text-yellow-700',
  active:    'bg-blue-50 text-blue-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-rose-50 text-rose-600',
}
function StatusBadge({ status }) {
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${STATUS_COLOR[status] || 'bg-gray-100 text-gray-500'}`}>
      {status || '—'}
    </span>
  )
}

const TABS = ['Overview', 'Orders', 'Delivery', 'Staff', 'Doc Verify', 'Activity']

const DELIVERY_STEPS = [
  'Booking Confirmed',
  'Documents Verified',
  'Payment Confirmed',
  'Pre-Delivery Inspection',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
]

const ORDER_STATUSES = ['pending', 'active', 'delivered', 'cancelled', 'blocked']
const STATUS_TRANSITIONS = {
  pending:   ['active', 'cancelled'],
  active:    ['cancelled', 'blocked'],
  blocked:   ['active', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export default function ManagerView() {
  const [tab, setTab]       = useState('Overview')
  const [orders, setOrders] = useState([])
  const [staff, setStaff]   = useState([])
  const [notifs, setNotifs] = useState([])
  const [logs, setLogs]     = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]             = useState('')
  const [orderSearch, setOrderSearch]   = useState('')
  const [orderStatusFilter, setOrderStatusFilter] = useState('')
  const [updatingStatusId, setUpdatingStatusId]   = useState(null)
  const [advancingOrderId, setAdvancingOrderId]   = useState(null)
  const [verifyingId, setVerifyingId]   = useState(null)

  useEffect(() => {
    Promise.allSettled([
      axios.get('/api/orders'),
      axios.get('/api/users'),
      axios.get('/api/notifications'),
      axios.get('/api/audit-logs?limit=80'),
    ]).then(([oRes, uRes, nRes, lRes]) => {
      if (oRes.status === 'fulfilled') setOrders(oRes.value.data)
      if (uRes.status === 'fulfilled') setStaff(uRes.value.data)
      if (nRes.status === 'fulfilled') setNotifs(nRes.value.data)
      if (lRes.status === 'fulfilled') setLogs(lRes.value.data?.logs || [])
    }).finally(() => setLoading(false))
  }, [])

  const pendingVerif  = orders.filter(o => o.current_department === 'Verification' && o.status !== 'cancelled')
  const overdue       = pendingVerif.filter(o => o.sla_deadline && new Date(o.sla_deadline) < new Date())
  const onTime        = pendingVerif.filter(o => !o.sla_deadline || new Date(o.sla_deadline) >= new Date())
  const escalations   = notifs.filter(n => n.type === 'escalation')
  const unreadEsc     = escalations.filter(n => !n.is_read)
  const verifiedOrders = orders.filter(o => o.current_department !== 'Verification' && o.status !== 'cancelled' && o.status !== 'pending')

  const filteredStaff = staff.filter(u =>
    !search || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase())
  )

  const filteredOrders = orders.filter(o => {
    const q = orderSearch.toLowerCase()
    const matchQ = !q ||
      o.customer_name?.toLowerCase().includes(q) ||
      String(o.id).includes(q) ||
      o.vehicle_model?.toLowerCase().includes(q)
    const matchStatus = !orderStatusFilter || o.status === orderStatusFilter
    return matchQ && matchStatus
  })

  const deliveryOrders = orders
    .filter(o => o.status !== 'cancelled' && o.status !== 'pending' && o.status !== 'blocked')
    .sort((a, b) => (b.delivery_step ?? 0) - (a.delivery_step ?? 0))

  async function handleStatusUpdate(order, newStatus) {
    if (newStatus === order.status) return
    if (newStatus === 'cancelled' && !window.confirm(`Cancel order #ORD-${String(order.id).padStart(4, '0')} for ${order.customer_name}?`)) return
    setUpdatingStatusId(order.id)
    try {
      const res = await axios.patch(`/api/orders/${order.id}/status`, { status: newStatus })
      setOrders(p => p.map(o => o.id === order.id ? { ...o, ...res.data } : o))
    } catch (err) {
      alert(err.response?.data?.error || 'Status update failed')
    } finally {
      setUpdatingStatusId(null)
    }
  }

  async function handleAdvanceStep(order, nextStep) {
    setAdvancingOrderId(order.id)
    try {
      const res = await axios.patch(`/api/orders/${order.id}/step`, { delivery_step: nextStep })
      setOrders(p => p.map(o => o.id === order.id ? { ...o, ...res.data } : o))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to advance stage')
    } finally {
      setAdvancingOrderId(null)
    }
  }

  async function handleVerify(order) {
    if (!window.confirm(`Verify booking #ORD-${String(order.id).padStart(4, '0')} for ${order.customer_name}?`)) return
    setVerifyingId(order.id)
    try {
      const res = await axios.patch(`/api/orders/${order.id}/verify`)
      setOrders(p => p.map(o => o.id === order.id ? { ...o, ...res.data } : o))
    } catch (err) {
      alert(err.response?.data?.error || 'Verification failed')
    } finally {
      setVerifyingId(null)
    }
  }

  async function markRead(id) {
    await axios.patch(`/api/notifications/${id}/read`)
    setNotifs(p => p.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-[28px] font-bold text-[#1a3a6b]">Manager Dashboard</h2>
        <p className="text-sm text-gray-500 font-medium mt-0.5">Supervise staff activity, document verification, and order progress.</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Staff',          val: staff.length,            cls: 'text-gray-900' },
          { label: 'Pending Verification', val: pendingVerif.length,     cls: 'text-amber-600' },
          { label: 'Overdue',              val: overdue.length,          cls: overdue.length > 0 ? 'text-rose-600' : 'text-gray-400' },
          { label: 'Escalations',          val: unreadEsc.length,        cls: unreadEsc.length > 0 ? 'text-rose-600' : 'text-gray-400' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{s.label}</p>
            <p className={`text-3xl font-bold mt-1 ${s.cls}`}>{s.val}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-lg text-xs font-bold transition-colors ${tab === t ? 'bg-white text-[#1a3a6b] shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {t}
            {t === 'Overview' && overdue.length > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 bg-rose-500 text-white text-[9px] rounded-full font-bold">{overdue.length}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {tab === 'Overview' && (
        <div className="space-y-5">
          {/* Pending Verifications */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Pending Document Verifications</h3>
              {overdue.length > 0 && (
                <span className="px-3 py-1 bg-rose-50 text-rose-600 text-[10px] font-bold rounded-full border border-rose-100">
                  {overdue.length} overdue
                </span>
              )}
            </div>
            {pendingVerif.length === 0 ? (
              <div className="p-14 text-center">
                <p className="font-semibold text-sm text-gray-600">All caught up!</p>
                <p className="text-xs text-gray-400 mt-1">No bookings pending verification.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Vehicle</th>
                      <th className="px-5 py-4">Booked</th>
                      <th className="px-5 py-4">Waiting</th>
                      <th className="px-5 py-4">SLA</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-sm">
                    {[...overdue, ...onTime].map(o => {
                      const isOD = o.sla_deadline && new Date(o.sla_deadline) < new Date()
                      return (
                        <tr key={o.id} className={isOD ? 'bg-rose-50/40' : 'hover:bg-gray-50/70'}>
                          <td className="px-5 py-4 font-bold text-[#1a3a6b] text-sm">#ORD-{String(o.id).padStart(4, '0')}</td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-800 text-xs">{o.customer_name}</p>
                            <p className="text-[10px] text-gray-400">{o.phone || '—'}</p>
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-600 font-medium">{o.vehicle_model || '—'}</td>
                          <td className="px-5 py-4 text-xs text-gray-500">{fmtDate(o.created_at)}</td>
                          <td className="px-5 py-4">
                            <span className={`text-xs font-bold ${hoursAgo(o.created_at) >= 24 ? 'text-rose-600' : hoursAgo(o.created_at) >= 12 ? 'text-amber-600' : 'text-gray-600'}`}>
                              {timeAgo(o.created_at)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            {isOD
                              ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-600 text-[10px] font-bold rounded-full border border-rose-200"><span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />OVERDUE</span>
                              : <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />ON TIME</span>
                            }
                          </td>
                          <td className="px-5 py-4">
                            <button onClick={() => handleVerify(o)} disabled={verifyingId === o.id}
                              className="px-4 py-2 bg-[#1a3a6b] hover:bg-[#152e55] text-white text-[11px] font-bold rounded-lg transition-colors disabled:opacity-60">
                              {verifyingId === o.id ? 'Verifying...' : 'Verify Docs'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Escalation Alerts */}
          {escalations.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900">Escalation Alerts</h3>
                {unreadEsc.length > 0 && (
                  <span className="px-2.5 py-1 bg-rose-50 text-rose-600 text-[10px] font-bold rounded-full border border-rose-100">{unreadEsc.length} unread</span>
                )}
              </div>
              <div className="divide-y divide-gray-50">
                {escalations.slice(0, 10).map(n => (
                  <div key={n.id} className={`flex items-start gap-4 px-6 py-4 ${!n.is_read ? 'bg-amber-50/40' : ''}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${!n.is_read ? 'bg-amber-100' : 'bg-gray-100'}`}>
                      <svg xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 ${!n.is_read ? 'text-amber-600' : 'text-gray-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800">{n.message}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">{timeAgo(n.created_at)}</p>
                    </div>
                    {!n.is_read && (
                      <button onClick={() => markRead(n.id)} className="text-[10px] text-[#1a3a6b] font-bold hover:underline shrink-0">
                        Mark read
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── ORDERS ── */}
      {tab === 'Orders' && (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="text" placeholder="Search by order #, customer, vehicle..."
              value={orderSearch} onChange={e => setOrderSearch(e.target.value)}
              className="w-72 border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]"
            />
            <select
              value={orderStatusFilter} onChange={e => setOrderStatusFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold text-gray-600 focus:outline-none focus:border-[#1a3a6b] bg-white"
            >
              <option value="">All Statuses</option>
              {ORDER_STATUSES.map(s => (
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
            <span className="text-xs text-gray-400 font-semibold">{filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''}</span>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-14 text-center">
              <p className="text-sm text-gray-500">No orders found.</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/60">
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Vehicle</th>
                      <th className="px-5 py-4">Stage</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Update Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredOrders.map(o => {
                      const transitions = STATUS_TRANSITIONS[o.status] || []
                      const isUpdating = updatingStatusId === o.id
                      return (
                        <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                          <td className="px-5 py-4 font-bold text-[#1a3a6b] text-sm">
                            #ORD-{String(o.id).padStart(4, '0')}
                            <p className="text-[10px] text-gray-400 font-normal">{fmtDate(o.created_at)}</p>
                          </td>
                          <td className="px-5 py-4">
                            <p className="text-xs font-semibold text-gray-800">{o.customer_name}</p>
                            <p className="text-[10px] text-gray-400">{o.phone || '—'}</p>
                          </td>
                          <td className="px-5 py-4 text-xs text-gray-600 font-medium">{o.vehicle_model || '—'}</td>
                          <td className="px-5 py-4"><DeptBadge dept={o.current_department} /></td>
                          <td className="px-5 py-4"><StatusBadge status={o.status} /></td>
                          <td className="px-5 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${o.payment_status === 'completed' ? 'bg-emerald-50 text-emerald-700' : o.payment_status === 'failed' ? 'bg-rose-50 text-rose-600' : 'bg-yellow-50 text-yellow-700'}`}>
                              {o.payment_status || 'pending'}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            {transitions.length === 0 ? (
                              <span className="text-[10px] text-gray-400 italic">No updates</span>
                            ) : (
                              <select
                                disabled={isUpdating}
                                value=""
                                onChange={e => handleStatusUpdate(o, e.target.value)}
                                className="border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#1a3a6b] bg-white disabled:opacity-50 cursor-pointer"
                              >
                                <option value="" disabled>{isUpdating ? 'Updating...' : 'Change to...'}</option>
                                {transitions.map(s => (
                                  <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                                ))}
                              </select>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── DELIVERY ── */}
      {tab === 'Delivery' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900">Customer Delivery Stages</h3>
              <p className="text-xs text-gray-400 mt-0.5">Track and advance each order's delivery progress.</p>
            </div>
            <span className="px-3 py-1 bg-[#e6f0fa] text-[#1a3a6b] text-[10px] font-bold rounded-full">
              {deliveryOrders.length} active order{deliveryOrders.length !== 1 ? 's' : ''}
            </span>
          </div>

          {deliveryOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-14 text-center">
              <p className="text-sm text-gray-500">No active orders in the delivery pipeline.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {deliveryOrders.map(o => {
                const cur = o.delivery_step ?? 0
                const isAdvancing = advancingOrderId === o.id
                const isDelivered = o.status === 'delivered' || cur >= 6
                return (
                  <div key={o.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                    {/* Order header */}
                    <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
                      <div className="flex items-center gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#1a3a6b]">#ORD-{String(o.id).padStart(4, '0')}</span>
                            <DeptBadge dept={o.current_department} />
                          </div>
                          <p className="text-xs text-gray-500 mt-0.5">{o.customer_name} · {o.vehicle_model || '—'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {isDelivered ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Delivered
                          </span>
                        ) : (
                          <span className="px-3 py-1 bg-[#e6f0fa] text-[#1a3a6b] text-[10px] font-bold rounded-full">
                            Stage {cur} / {DELIVERY_STEPS.length - 1}
                          </span>
                        )}
                        {o.pickup_date && (
                          <span className="text-[10px] text-gray-400 font-medium">
                            Delivery: {fmtDate(o.pickup_date)}{o.pickup_time ? ` · ${o.pickup_time}` : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Step list */}
                    <div className="px-6 py-4 space-y-2">
                      {DELIVERY_STEPS.map((label, i) => {
                        const done   = i < cur
                        const active = i === cur
                        const isNext = i === cur + 1
                        return (
                          <div key={label} className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors ${
                            done   ? 'bg-emerald-50 border-emerald-100' :
                            active ? 'bg-[#e6f0fa] border-blue-100'    : 'border-gray-100 bg-gray-50/40'
                          }`}>
                            {/* Circle */}
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                              done   ? 'bg-emerald-500 text-white' :
                              active ? 'bg-[#1a3a6b] text-white'  : 'bg-gray-200 text-gray-400'
                            }`}>
                              {done ? (
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
                                </svg>
                              ) : i + 1}
                            </div>
                            {/* Label */}
                            <span className={`text-xs font-semibold flex-1 ${
                              done ? 'text-emerald-700' : active ? 'text-[#1a3a6b]' : 'text-gray-400'
                            }`}>{label}</span>
                            {/* Status */}
                            {done   && <span className="text-[10px] text-emerald-600 font-bold shrink-0">Done</span>}
                            {active && <span className="text-[10px] text-[#1a3a6b] font-bold animate-pulse shrink-0">Current</span>}
                            {/* Advance button — only for manual stages (step >= 3) */}
                            {isNext && i >= 3 && !isDelivered && (
                              <button
                                onClick={() => handleAdvanceStep(o, i)}
                                disabled={isAdvancing}
                                className="ml-2 px-3 py-1.5 bg-[#1a3a6b] text-white rounded-lg text-[10px] font-bold hover:bg-[#152e55] disabled:opacity-60 transition-colors shrink-0"
                              >
                                {isAdvancing ? '...' : `Mark ${label}`}
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── STAFF ── */}
      {tab === 'Staff' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="text" placeholder="Search staff by name or email..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-72 border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]"
            />
            <span className="text-xs text-gray-400 font-semibold">{filteredStaff.length} staff member{filteredStaff.length !== 1 ? 's' : ''}</span>
          </div>

          {filteredStaff.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-14 text-center">
              <p className="text-sm text-gray-500">No staff members found.</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/60">
                      <th className="px-5 py-4">Staff Member</th>
                      <th className="px-5 py-4">Email</th>
                      <th className="px-5 py-4">Role</th>
                      <th className="px-5 py-4">Joined</th>
                      <th className="px-5 py-4">Vehicles Added</th>
                      <th className="px-5 py-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredStaff.map(u => (
                      <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-extrabold shrink-0 ${avatarColor(u.name)}`}>
                              {initials(u.name)}
                            </div>
                            <span className="text-sm font-semibold text-gray-800">{u.name}</span>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-xs text-gray-500">{u.email}</td>
                        <td className="px-5 py-4">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                            {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-gray-500">{fmtDate(u.created_at)}</td>
                        <td className="px-5 py-4 text-xs font-bold text-gray-700">{u.vehicle_count || 0}</td>
                        <td className="px-5 py-4">
                          {u.is_blocked
                            ? <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-100">Blocked</span>
                            : <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Active</span>
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── DOC VERIFY ── */}
      {tab === 'Doc Verify' && (
        <div className="space-y-5">
          {/* Pending */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Awaiting Verification</h3>
                <p className="text-xs text-gray-400 mt-0.5">Orders currently at the document verification stage.</p>
              </div>
              <span className="px-3 py-1 bg-amber-50 text-amber-700 text-[10px] font-bold rounded-full border border-amber-100">
                {pendingVerif.length} pending
              </span>
            </div>
            {pendingVerif.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-gray-600">All documents verified</p>
                <p className="text-xs text-gray-400 mt-1">No orders are waiting for document verification.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Vehicle</th>
                      <th className="px-5 py-4">Submitted</th>
                      <th className="px-5 py-4">Waiting</th>
                      <th className="px-5 py-4">SLA</th>
                      <th className="px-5 py-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-xs text-gray-600">
                    {[...overdue, ...onTime].map(o => {
                      const isOD = o.sla_deadline && new Date(o.sla_deadline) < new Date()
                      return (
                        <tr key={o.id} className={isOD ? 'bg-rose-50/30' : 'hover:bg-gray-50/70'}>
                          <td className="px-5 py-4 font-bold text-[#1a3a6b]">#ORD-{String(o.id).padStart(4, '0')}</td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-gray-800">{o.customer_name}</p>
                            <p className="text-[10px] text-gray-400">{o.phone || '—'}</p>
                          </td>
                          <td className="px-5 py-4 font-medium text-gray-700">{o.vehicle_model || '—'}</td>
                          <td className="px-5 py-4 text-gray-500">{fmtDate(o.created_at)}</td>
                          <td className="px-5 py-4">
                            <span className={`font-bold ${hoursAgo(o.created_at) >= 24 ? 'text-rose-600' : hoursAgo(o.created_at) >= 12 ? 'text-amber-600' : 'text-gray-600'}`}>
                              {timeAgo(o.created_at)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            {isOD
                              ? <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-50 text-rose-600 text-[10px] font-bold rounded-full border border-rose-200"><span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />OVERDUE</span>
                              : <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />ON TIME</span>
                            }
                          </td>
                          <td className="px-5 py-4">
                            <button onClick={() => handleVerify(o)} disabled={verifyingId === o.id}
                              className="px-4 py-2 bg-[#1a3a6b] hover:bg-[#152e55] text-white text-[11px] font-bold rounded-lg transition-colors disabled:opacity-60">
                              {verifyingId === o.id ? 'Verifying...' : 'Verify Docs'}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Verified / Passed */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">Verified Orders</h3>
                <p className="text-xs text-gray-400 mt-0.5">Orders that have passed document verification and moved forward.</p>
              </div>
              <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100">
                {verifiedOrders.length} verified
              </span>
            </div>
            {verifiedOrders.length === 0 ? (
              <div className="p-10 text-center text-gray-400 text-sm">No verified orders yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                      <th className="px-5 py-4">Order</th>
                      <th className="px-5 py-4">Customer</th>
                      <th className="px-5 py-4">Vehicle</th>
                      <th className="px-5 py-4">Current Stage</th>
                      <th className="px-5 py-4">Order Status</th>
                      <th className="px-5 py-4">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-xs text-gray-600">
                    {verifiedOrders.map(o => (
                      <tr key={o.id} className="hover:bg-gray-50/70 transition-colors">
                        <td className="px-5 py-4 font-bold text-[#1a3a6b]">#ORD-{String(o.id).padStart(4, '0')}</td>
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-800">{o.customer_name}</p>
                          <p className="text-[10px] text-gray-400">{o.phone || '—'}</p>
                        </td>
                        <td className="px-5 py-4 font-medium text-gray-700">{o.vehicle_model || '—'}</td>
                        <td className="px-5 py-4"><DeptBadge dept={o.current_department} /></td>
                        <td className="px-5 py-4"><StatusBadge status={o.status} /></td>
                        <td className="px-5 py-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${o.payment_status === 'completed' ? 'bg-emerald-50 text-emerald-700' : o.payment_status === 'failed' ? 'bg-rose-50 text-rose-600' : 'bg-yellow-50 text-yellow-700'}`}>
                            {o.payment_status || 'pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="bg-gray-50/60 border-t border-gray-100 px-6 py-3">
              <p className="text-xs text-gray-400 font-semibold">{verifiedOrders.length} orders passed verification</p>
            </div>
          </div>
        </div>
      )}

      {/* ── ACTIVITY ── */}
      {tab === 'Activity' && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-50">
            <h3 className="text-sm font-bold text-gray-900">Staff Activity Log</h3>
            <p className="text-xs text-gray-400 mt-0.5">Recent actions performed by staff — read-only supervisor view.</p>
          </div>
          {logs.length === 0 ? (
            <div className="p-14 text-center text-gray-400 text-sm">No activity recorded yet.</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {logs.map(l => (
                <div key={l.id} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50/60 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-extrabold shrink-0 ${avatarColor(l.user_name)}`}>
                    {initials(l.user_name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-gray-800">{l.user_name || 'Unknown'}</span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                        {l.user_role || 'Staff'}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-gray-100 text-[10px] font-bold text-gray-600">
                        {l.action}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5 truncate max-w-lg">
                      {l.entity_type && <span className="font-medium text-gray-600">{l.entity_type}</span>}
                      {l.entity_id ? ` #${l.entity_id}` : ''}
                      {l.details ? ` — ${typeof l.details === 'object' ? JSON.stringify(l.details) : l.details}` : ''}
                    </p>
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0">{timeAgo(l.created_at)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="bg-gray-50/60 border-t border-gray-100 px-6 py-3">
            <p className="text-xs text-gray-400 font-semibold">{logs.length} recent actions</p>
          </div>
        </div>
      )}
    </div>
  )
}
