import { useEffect, useState } from 'react'
import axios from 'axios'

const DEPARTMENTS = ['Verification', 'Sales', 'Insurance', 'RTO', 'PDI', 'Accessories', 'Accounts', 'Delivery']

const DEFAULT_SLA = { Verification: 24, Sales: 24, Insurance: 48, RTO: 72, PDI: 24, Accessories: 12, Accounts: 24, Delivery: 6 }

function slaColor(status) {
  if (status === 'breached') return 'bg-rose-50 text-rose-700 border border-rose-200'
  if (status === 'warning')  return 'bg-orange-50 text-orange-700 border border-orange-200'
  if (status === 'on_time')  return 'bg-emerald-50 text-emerald-700 border border-emerald-200'
  return 'bg-gray-100 text-gray-500'
}

function slaLabel(status) {
  if (status === 'breached') return 'SLA Breached'
  if (status === 'warning')  return 'Warning'
  if (status === 'on_time')  return 'On Time'
  return 'No SLA'
}

function fmtHours(h) {
  if (h == null) return '—'
  const hrs = Math.abs(parseFloat(h))
  if (hrs < 1) return `${Math.round(hrs * 60)}m`
  return `${hrs.toFixed(1)}h`
}

function DeptCard({ dept, slaHours, orderCount, onEdit, canAct }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{dept}</p>
          <p className="text-2xl font-extrabold text-[#1a3a6b] mt-1">{slaHours}h</p>
          <p className="text-[10px] text-gray-400 font-medium mt-0.5">SLA deadline</p>
        </div>
        {canAct && (
        <button onClick={() => onEdit(dept, slaHours)}
          className="p-1.5 rounded-lg text-gray-400 hover:bg-blue-50 hover:text-[#1a3a6b] transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        )}
      </div>
      <div className="flex items-center gap-1.5 mt-3 pt-3 border-t border-gray-50">
        <span className="w-1.5 h-1.5 rounded-full bg-[#1a3a6b]" />
        <p className="text-xs text-gray-500 font-semibold">{orderCount} active order{orderCount !== 1 ? 's' : ''}</p>
      </div>
    </div>
  )
}

export default function SLA() {
  const _cu = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canAct = ['Super Admin', 'Admin'].includes(_cu.role)
  const [settings, setSettings]  = useState({})
  const [orders, setOrders]      = useState([])
  const [loading, setLoading]    = useState(true)
  const [editDept, setEditDept]  = useState(null)
  const [editHours, setEditHours] = useState('')
  const [saving, setSaving]      = useState(false)
  const [escalating, setEscalating] = useState(null)

  useEffect(() => { load() }, [])

  function load() {
    setLoading(true)
    Promise.all([
      axios.get('/api/sla/settings').catch(() => ({ data: [] })),
      axios.get('/api/sla/status').catch(() => ({ data: [] })),
    ]).then(([s, o]) => {
      const map = { ...DEFAULT_SLA }
      ;(s.data || []).forEach(r => { map[r.department] = r.sla_hours })
      setSettings(map)
      setOrders(o.data || [])
    }).finally(() => setLoading(false))
  }

  async function saveSLA() {
    if (!editDept || !editHours) return
    setSaving(true)
    try {
      await axios.put(`/api/sla/settings/${editDept}`, { sla_hours: editHours })
      setSettings(p => ({ ...p, [editDept]: parseInt(editHours) }))
      setEditDept(null)
    } catch (err) { alert(err.response?.data?.error || 'Update failed') }
    finally { setSaving(false) }
  }

  async function escalate(orderId) {
    setEscalating(orderId)
    try {
      await axios.post(`/api/sla/escalate/${orderId}`)
      setOrders(p => p.map(o => o.id === orderId ? { ...o, escalated: true } : o))
    } catch (err) { alert(err.response?.data?.error || 'Escalation failed') }
    finally { setEscalating(null) }
  }

  const deptCounts = {}
  DEPARTMENTS.forEach(d => { deptCounts[d] = orders.filter(o => o.current_department === d).length })

  const breached = orders.filter(o => o.sla_status === 'breached').length
  const warning  = orders.filter(o => o.sla_status === 'warning').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[28px] font-bold text-[#1a3a6b]">SLA & Escalation Management</h2>
          <p className="text-sm text-gray-500 font-medium mt-0.5">Monitor department timelines and manage escalations.</p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Alert banners */}
      {(breached > 0 || warning > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {breached > 0 && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-5 py-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-500 flex items-center justify-center shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold text-rose-700">{breached} SLA Breach{breached > 1 ? 'es' : ''}</p>
                <p className="text-xs text-rose-500">Orders past deadline — escalation required</p>
              </div>
            </div>
          )}
          {warning > 0 && (
            <div className="bg-orange-50 border border-orange-200 rounded-xl px-5 py-4 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-orange-400 flex items-center justify-center shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-bold text-orange-700">{warning} Order{warning > 1 ? 's' : ''} Nearing Deadline</p>
                <p className="text-xs text-orange-500">Less than 2 hours remaining</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Department SLA Cards */}
      <div>
        <h3 className="text-sm font-bold text-gray-700 mb-3">Department SLA Settings</h3>
        {loading ? (
          <div className="h-32 flex items-center justify-center">
            <div className="animate-spin rounded-full h-7 w-7 border-4 border-blue-500 border-t-transparent" />
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-4">
            {DEPARTMENTS.map(dept => (
              <DeptCard key={dept} dept={dept} slaHours={settings[dept] || DEFAULT_SLA[dept]} orderCount={deptCounts[dept] || 0}
                canAct={canAct}
                onEdit={(d, h) => { setEditDept(d); setEditHours(String(h)) }} />
            ))}
          </div>
        )}
      </div>

      {/* Active Orders SLA Status */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-800">Active Orders — SLA Status</h3>
          <span className="text-xs font-semibold text-gray-400">{orders.length} orders tracked</span>
        </div>
        {loading ? (
          <div className="p-10 text-center"><div className="animate-spin rounded-full h-7 w-7 border-4 border-blue-500 border-t-transparent mx-auto" /></div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-gray-500">No active orders</p>
            <p className="text-xs text-gray-400 mt-1">All orders are completed or no orders exist.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
                  <th className="px-5 py-3.5">Order</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Vehicle</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">SLA Deadline</th>
                  <th className="px-5 py-3.5">Time Left</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-sm text-gray-600">
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <span className="font-bold text-[#1a3a6b] text-sm">#ORD-{String(o.id).padStart(4,'0')}</span>
                      {o.escalated && <span className="ml-2 px-1.5 py-0.5 bg-rose-100 text-rose-600 text-[9px] font-bold rounded uppercase">Escalated</span>}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-gray-700">{o.customer_name}</td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">{o.vehicle_model || '—'}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-1 bg-[#e6f0fa] text-[#1a3a6b] rounded-full text-[10px] font-bold">
                        {o.current_department || 'Sales'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500">
                      {o.sla_deadline ? new Date(o.sla_deadline).toLocaleString('en-IN', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' }) : '—'}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-bold">
                      {o.sla_status === 'breached'
                        ? <span className="text-rose-600">Overdue by {fmtHours(Math.abs(o.hours_remaining))}</span>
                        : o.hours_remaining != null
                          ? <span className={o.sla_status === 'warning' ? 'text-orange-500' : 'text-emerald-600'}>{fmtHours(o.hours_remaining)} left</span>
                          : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${slaColor(o.sla_status)}`}>
                        {slaLabel(o.sla_status)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      {!o.escalated && (o.sla_status === 'breached' || o.sla_status === 'warning') && (
                        <button
                          onClick={() => escalate(o.id)}
                          disabled={escalating === o.id}
                          className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 disabled:opacity-60 text-white text-[10px] font-bold rounded-lg transition-colors">
                          {escalating === o.id ? '...' : 'Escalate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit SLA Modal */}
      {editDept && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 flex justify-between items-center">
              <div>
                <h3 className="text-sm font-bold text-white">Edit SLA — {editDept}</h3>
                <p className="text-[10px] text-blue-200 mt-0.5">Set deadline hours for this department</p>
              </div>
              <button onClick={() => setEditDept(null)} className="text-white/70 hover:text-white">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">SLA Hours</label>
                <input type="number" min="1" value={editHours} onChange={e => setEditHours(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b]" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setEditDept(null)} className="flex-1 border border-gray-200 rounded-lg py-2.5 text-xs font-bold text-gray-500 hover:bg-gray-50">Cancel</button>
                <button onClick={saveSLA} disabled={saving} className="flex-1 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg py-2.5 text-xs font-bold disabled:opacity-60">
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
