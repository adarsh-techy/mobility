import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const PAYMENT_MODES = ['Full Payment', 'Finance / Loan', 'Partial + Loan', 'Exchange + Finance', 'Corporate / Fleet', 'Other']

function fmt(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
function initials(n = '') {
  return n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?'
}
function currency(v) {
  return '₹' + parseFloat(v || 0).toLocaleString('en-IN')
}

const STAT_COLORS = {
  pending:    'bg-orange-50 text-orange-600 border-orange-200',
  completed:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  processing: 'bg-blue-50 text-blue-600 border-blue-200',
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function Accounts() {
  const navigate = useNavigate()
  const [orders, setOrders]       = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [modal, setModal]         = useState(null)   // order being actioned
  const [donePopup, setDonePopup] = useState(null)   // { orderId, customer }
  const [form, setForm] = useState({
    payment_mode: 'Full Payment', payment_ref: '', finance_company: '',
    loan_amount: '', down_payment: '', remarks: '',
    staffName: '', staffId: '', staffType: '',
  })
  const [saving, setSaving] = useState(false)

  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canAct = ['Super Admin', 'Admin'].includes(currentUser.role)

  useEffect(() => {
    axios.get('/api/orders')
      .then(r => setOrders(
        r.data.filter(o => o.current_department === 'Accounts' || o.current_department === 'Delivery')
      ))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function openModal(order) {
    setForm({
      payment_mode: 'Full Payment', payment_ref: '', finance_company: '',
      loan_amount: '', down_payment: '', remarks: '',
      staffName: currentUser.name || currentUser.email || '',
      staffId: '',
      staffType: currentUser.role || '',
    })
    setModal(order)
  }

  async function handleComplete() {
    if (!modal) return
    if (!form.staffName.trim()) return alert('Enter staff name')
    if (!form.staffId.trim())   return alert('Enter staff ID')
    setSaving(true)
    try {
      await axios.patch(`/api/orders/${modal.id}/accounts-complete`, {
        payment_mode:    form.payment_mode,
        payment_ref:     form.payment_ref,
        finance_company: form.payment_mode === 'Finance / Loan' || form.payment_mode === 'Partial + Loan' ? form.finance_company : '',
        loan_amount:     parseFloat(form.loan_amount) || 0,
        down_payment:    parseFloat(form.down_payment) || 0,
        remarks:         form.remarks,
      })
      setOrders(p => p.filter(o => o.id !== modal.id))
      setDonePopup({ orderId: modal.id, customer: modal.customer_name })
      setModal(null)
      setTimeout(() => setDonePopup(null), 3500)
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to complete accounts')
    } finally { setSaving(false) }
  }

  const pending = orders.filter(o => o.current_department === 'Accounts').length

  const filtered = orders.filter(o => {
    const q = search.toLowerCase()
    return !q ||
      o.customer_name?.toLowerCase().includes(q) ||
      o.vehicle_model?.toLowerCase().includes(q) ||
      String(o.id).includes(q)
  })

  const isFinance = form.payment_mode === 'Finance / Loan' || form.payment_mode === 'Partial + Loan' || form.payment_mode === 'Exchange + Finance'

  return (
    <div className="space-y-6">

      {/* Done Popup */}
      {donePopup && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-80 bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className="h-1.5 bg-emerald-500 w-full" />
            <div className="px-6 py-7 text-center">
              <div className="w-16 h-16 bg-emerald-50 rounded-full mx-auto flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
              </div>
              <h3 className="text-base font-extrabold text-gray-900 mb-1">Accounts Cleared!</h3>
              <p className="text-xs text-gray-500">Order <span className="font-bold text-[#1a3a6b]">#ORD-{String(donePopup.orderId).padStart(4,'0')}</span> for <span className="font-semibold">{donePopup.customer}</span> has been cleared.</p>
              <div className="mt-3 flex items-center gap-2 bg-blue-50 rounded-xl px-3 py-2 text-xs font-semibold text-blue-700">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 7l5 5-5 5"/></svg>
                Order advanced to Delivery stage
              </div>
              <div className="mt-3 h-1 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full" style={{width:'100%',animation:'shrink 3.5s linear forwards'}} />
              </div>
            </div>
          </div>
          <style>{`@keyframes shrink{from{width:100%}to{width:0%}}`}</style>
        </div>
      )}

      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[28px] font-bold text-[#1a3a6b]">Accounts</h2>
          <p className="text-sm text-gray-500 mt-0.5">Payment verification &amp; finance clearance for vehicle deliveries.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 bg-[#e6f0fa] text-[#1a3a6b] text-xs font-bold rounded-full">
            {pending} Pending
          </span>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Pending Clearance', value: orders.length,  icon: '⏳', bg: 'bg-orange-50', color: 'text-orange-600' },
          { label: 'Total Value',       value: currency(orders.reduce((s,o) => s + parseFloat(o.amount||0), 0)), icon: '₹', bg: 'bg-emerald-50', color: 'text-emerald-700' },
          { label: 'Finance Orders',    value: '—',            icon: '🏦', bg: 'bg-blue-50',    color: 'text-blue-600' },
          { label: 'Avg. Amount',       value: orders.length ? currency(orders.reduce((s,o) => s + parseFloat(o.amount||0), 0) / orders.length) : '—', icon: '📊', bg: 'bg-purple-50', color: 'text-purple-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center text-lg`}>{s.icon}</div>
            <div>
              <p className={`text-sm font-extrabold ${s.color}`}>{s.value}</p>
              <p className="text-[10px] text-gray-400 font-semibold">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="relative w-72">
        <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"/></svg>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search customer, vehicle, order..."
          className="w-full bg-white border border-gray-200 rounded-lg pl-9 pr-4 py-2 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
      </div>

      {/* Orders */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-16 text-center">
          <div className="w-16 h-16 bg-emerald-50 rounded-full mx-auto flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-emerald-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          </div>
          <p className="font-semibold text-gray-600 text-sm">No orders pending accounts clearance</p>
          <p className="text-xs text-gray-400 mt-1">All orders have been cleared. Check back later.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(order => (
            <div key={order.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
              {/* Card top bar */}
              <div className="h-1 bg-gradient-to-r from-[#1a3a6b] to-blue-400" />

              <div className="p-5 space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#e6f0fa] flex items-center justify-center shrink-0">
                      <span className="text-xs font-bold text-[#1a3a6b]">{initials(order.customer_name)}</span>
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{order.customer_name}</p>
                      <p className="text-[10px] text-gray-400">{order.phone || '—'}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#1a3a6b]">#ORD-{String(order.id).padStart(4,'0')}</span>
                </div>

                {/* Vehicle */}
                <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3">
                  {order.vehicle_image_url ? (
                    <img src={order.vehicle_image_url} alt={order.vehicle_model} className="w-16 h-10 object-contain rounded-lg shrink-0" />
                  ) : (
                    <div className="w-16 h-10 bg-gradient-to-br from-blue-50 to-slate-100 rounded-lg flex items-center justify-center shrink-0">
                      <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5"/></svg>
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-gray-800 truncate">{order.vehicle_model || 'Vehicle'}</p>
                    <p className="text-[10px] text-gray-400">{order.registration_number || '—'}</p>
                    {order.colour && <span className="text-[9px] font-bold text-blue-600">{order.colour}</span>}
                  </div>
                </div>

                {/* Financials grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-emerald-50 rounded-xl p-3">
                    <p className="text-[10px] text-emerald-600 font-bold uppercase mb-0.5">Total Amount</p>
                    <p className="font-extrabold text-emerald-800 text-sm">{currency(order.amount)}</p>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-3">
                    <p className="text-[10px] text-blue-600 font-bold uppercase mb-0.5">Payment</p>
                    <p className={`font-bold capitalize text-sm ${order.payment_status === 'completed' ? 'text-emerald-700' : 'text-orange-600'}`}>
                      {order.payment_status || 'pending'}
                    </p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Delivery Type</p>
                    <p className="font-semibold text-gray-700 capitalize">{order.delivery_type || '—'}</p>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-[10px] text-gray-400 font-bold uppercase mb-0.5">Booked On</p>
                    <p className="font-semibold text-gray-700">{fmt(order.created_at)}</p>
                  </div>
                </div>

                {order.assigned_staff && (
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-700">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                    Sales: {order.assigned_staff}
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-1 border-t border-gray-50">
                  <button onClick={() => navigate(`/orders/${order.id}`)}
                    className="flex-1 py-2 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                    View Order
                  </button>
                  {order.current_department === 'Accounts' && canAct ? (
                    <button onClick={() => openModal(order)}
                      className="flex-1 py-2 rounded-lg bg-[#1a3a6b] hover:bg-[#152e55] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                      Mark Complete
                    </button>
                  ) : order.current_department !== 'Accounts' ? (
                    <span className="flex-1 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                      Cleared ✓ → Delivery
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Completion Modal ── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !saving && setModal(null)} />
          <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">

            {/* Modal header */}
            <div className="bg-[#1a3a6b] px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Accounts Clearance</h3>
                  <p className="text-[10px] text-blue-200 mt-0.5">
                    #ORD-{String(modal.id).padStart(4,'0')} · {modal.customer_name} · {currency(modal.amount)}
                  </p>
                </div>
                <button onClick={() => !saving && setModal(null)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">

              {/* Payment Mode */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Payment Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_MODES.map(m => (
                    <button key={m} onClick={() => setForm(f => ({ ...f, payment_mode: m }))}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-left ${form.payment_mode === m ? 'bg-[#1a3a6b] text-white border-[#1a3a6b]' : 'bg-gray-50 text-gray-600 border-gray-200 hover:border-[#1a3a6b]'}`}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Reference */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Payment Reference / Receipt No.</label>
                <input type="text" value={form.payment_ref}
                  onChange={e => setForm(f => ({ ...f, payment_ref: e.target.value }))}
                  placeholder="e.g. NEFT/RTGS ref, Cheque no., DD no."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
              </div>

              {/* Finance fields — conditional */}
              {isFinance && (
                <div className="bg-blue-50 rounded-xl p-4 space-y-3 border border-blue-100">
                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Finance / Loan Details</p>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Finance Company / Bank</label>
                    <input type="text" value={form.finance_company}
                      onChange={e => setForm(f => ({ ...f, finance_company: e.target.value }))}
                      placeholder="e.g. HDFC Bank, Bajaj Finance, SBI"
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Loan Amount (₹)</label>
                      <input type="number" value={form.loan_amount}
                        onChange={e => setForm(f => ({ ...f, loan_amount: e.target.value }))}
                        placeholder="0"
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Down Payment (₹)</label>
                      <input type="number" value={form.down_payment}
                        onChange={e => setForm(f => ({ ...f, down_payment: e.target.value }))}
                        placeholder="0"
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                    </div>
                  </div>
                </div>
              )}

              {/* Remarks */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Remarks (optional)</label>
                <textarea value={form.remarks} rows={2}
                  onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))}
                  placeholder="Any special notes about this payment..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] resize-none" />
              </div>

              {/* Staff Verification */}
              <div className="bg-amber-50 rounded-xl p-4 space-y-3 border border-amber-100">
                <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  Staff Verification
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Staff Name</label>
                    <input type="text" value={form.staffName} readOnly
                      className="w-full bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 text-xs font-bold text-indigo-700 cursor-default" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Staff ID</label>
                    <input type="text" value={form.staffId} readOnly
                      className="w-full bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 text-xs font-bold text-indigo-700 cursor-default" />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Role / Designation</label>
                  <input type="text" value={form.staffType} readOnly
                    className="w-full bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 text-xs font-bold text-indigo-700 cursor-default" />
                </div>
              </div>

              {/* Journey preview */}
              <div className="bg-gray-50 rounded-xl p-3 flex items-center gap-2 text-[10px] font-bold text-gray-500">
                <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded">Accounts ✓</span>
                <svg className="w-4 h-4 text-gray-300" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5"/></svg>
                <span className="px-2 py-0.5 bg-[#1a3a6b] text-white rounded">Delivery</span>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-1">
                <button onClick={() => !saving && setModal(null)} disabled={saving}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50">
                  Cancel
                </button>
                <button onClick={handleComplete} disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60 transition-colors">
                  {saving ? (
                    <><div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> Saving…</>
                  ) : (
                    <><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg> Confirm Accounts Cleared</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
