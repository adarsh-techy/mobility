import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import axios from 'axios'

const COLOR_HEX = {
  white: '#f5f5f5', pearl: '#f0f0f0', black: '#1a1a1a', midnight: '#0d0d0d',
  silver: '#c0c0c0', red: '#c0392b', flame: '#e74c3c', blue: '#1a3a6b',
  navy: '#001f5b', grey: '#95a5a6', granite: '#6d7f8e', green: '#27ae60',
  orange: '#e67e22', gold: '#d4ac0d', brown: '#8b4513', purple: '#8e44ad',
}
function colorHex(name = '') {
  const lower = name.toLowerCase()
  for (const [k, v] of Object.entries(COLOR_HEX)) {
    if (lower.includes(k)) return v
  }
  return '#d1d5db'
}

const WORKFLOW_STAGES = ['Verification', 'PDI', 'Accounts', 'Delivery']

const DELIVERY_STEPS = [
  'Booking Confirmed',
  'Documents Verified',
  'Payment Confirmed',
  'Pre-Delivery Inspection',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
]

const STAGE_ICONS = {
  Verification: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
  PDI: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  Accounts: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
    </svg>
  ),
  Delivery: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
    </svg>
  ),
}

// Which stages are "done" given the current department
function getStageStatus(stage, currentDept, orderStatus) {
  if (orderStatus === 'delivered') return 'done'
  if (!currentDept) return 'pending'
  const currentIdx = WORKFLOW_STAGES.indexOf(currentDept)
  const stageIdx = WORKFLOW_STAGES.indexOf(stage)
  if (stageIdx < currentIdx) return 'done'
  if (stageIdx === currentIdx) return 'active'
  return 'pending'
}

// Customer can schedule delivery when PDI is done (order is in Accounts or Delivery stage)
function canScheduleDelivery(order) {
  if (!order || order.status === 'delivered' || order.status === 'cancelled') return false
  const postPdiStages = ['Accounts', 'Delivery']
  return postPdiStages.includes(order.current_department)
}

function fmt(date) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function initials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

// ─── Schedule Delivery Modal ──────────────────────────────────────────────────
function ScheduleModal({ order, onClose, onSaved }) {
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split('T')[0]

  const [form, setForm] = useState({
    pickup_date: order.pickup_date ? new Date(order.pickup_date).toISOString().split('T')[0] : '',
    pickup_time: order.pickup_time || '',
    address: order.address || '',
    city: order.city || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM']

  async function handleSubmit(e) {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await axios.patch(`/api/orders/${order.id}/schedule-delivery`, form)
      onSaved(res.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to schedule delivery')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-[#1a3a6b] px-6 py-5 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Schedule Delivery</h3>
              <p className="text-[11px] text-blue-200 mt-0.5">Order #{String(order.id).padStart(4, '0')} · {order.vehicle_model || 'Your Vehicle'}</p>
            </div>
            <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Date */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Preferred Delivery Date</label>
            <input type="date" required min={minDate} value={form.pickup_date}
              onChange={e => setForm(f => ({ ...f, pickup_date: e.target.value }))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]" />
          </div>

          {/* Time Slot */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Preferred Time Slot</label>
            <div className="grid grid-cols-4 gap-2">
              {TIME_SLOTS.map(slot => (
                <button key={slot} type="button"
                  onClick={() => setForm(f => ({ ...f, pickup_time: slot }))}
                  className={`py-2 rounded-lg text-[11px] font-bold border transition-colors ${
                    form.pickup_time === slot
                      ? 'bg-[#1a3a6b] text-white border-[#1a3a6b]'
                      : 'border-gray-200 text-gray-600 hover:border-[#1a3a6b] hover:text-[#1a3a6b]'
                  }`}>
                  {slot}
                </button>
              ))}
            </div>
            {!form.pickup_time && <p className="text-[10px] text-gray-400 mt-1.5">Select a time slot above</p>}
          </div>

          {/* Address */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Delivery Address</label>
            <input type="text" value={form.address}
              onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
              placeholder="House / Flat / Street address"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b] mb-2" />
            <input type="text" value={form.city}
              onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
              placeholder="City"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-700 focus:outline-none focus:border-[#1a3a6b]" />
          </div>

          {error && <p className="text-xs text-red-500 font-medium">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving || !form.pickup_time}
              className="flex-1 py-2.5 rounded-lg bg-[#1a3a6b] text-white text-xs font-bold hover:bg-[#152e55] transition-colors disabled:opacity-60">
              {saving ? 'Confirming...' : 'Confirm Delivery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function OrderDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [editStatus, setEditStatus] = useState('')
  const [editPayment, setEditPayment] = useState('')
  const [editAssignedStaff, setEditAssignedStaff] = useState('')
  const [saving, setSaving] = useState(false)
  const [showSchedule, setShowSchedule] = useState(false)
  const [docs, setDocs] = useState([])
  const [activityPopup, setActivityPopup] = useState(null) // { action, time }
  const [verifyModal, setVerifyModal]     = useState(null)     // { docId, staffName, staffId }
  const [saveModal, setSaveModal]         = useState(null)     // { staffName, staffId, staffType, confirming }
  const [docVerifyModal, setDocVerifyModal] = useState(null)   // { staffName, staffId, staffType, confirming }
  const [advancingStep, setAdvancingStep] = useState(null)
  const [confirming, setConfirming] = useState(false)

  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const isStaff = ['Super Admin', 'Admin', 'Staff', 'Manager'].includes(currentUser.role)
  const isOwner = order?.user_id === currentUser.id

  useEffect(() => {
    axios.get(`/api/orders/${id}`)
      .then(res => {
        setOrder(res.data)
        setEditStatus(res.data.status)
        setEditPayment(res.data.payment_status)
        setEditAssignedStaff(
          res.data.assigned_staff ||
          currentUser.name ||
          currentUser.email ||
          ''
        )
      })
      .catch(() => navigate('/orders'))
      .finally(() => setLoading(false))
    axios.get(`/api/documents?order_id=${id}`)
      .then(r => setDocs(r.data))
      .catch(() => {})
  }, [id, navigate])

  function showActivity(action) {
    setActivityPopup({ action, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) })
    setTimeout(() => setActivityPopup(null), 5000)
  }

  async function verifyDocDirect(docId) {
    try {
      await axios.patch(`/api/documents/${docId}/status`, { status: 'verified' })
      setDocs(p => p.map(d => d.id === docId ? { ...d, status: 'verified' } : d))
      showActivity(`Document Verified`)
    } catch (err) { alert(err.response?.data?.error || 'Failed to verify') }
  }

  function openVerifyModal(docId) {
    setVerifyModal({
      docId,
      staffName: currentUser.name || currentUser.email || '',
      staffId: '',
      confirming: false,
    })
  }

  async function confirmVerify() {
    if (!verifyModal) return
    if (!verifyModal.staffName.trim()) return alert('Please enter staff name')
    if (!verifyModal.staffId.trim()) return alert('Please enter staff ID')
    setVerifyModal(p => ({ ...p, confirming: true }))
    try {
      await axios.patch(`/api/documents/${verifyModal.docId}/status`, { status: 'verified' })
      setDocs(p => p.map(d => d.id === verifyModal.docId ? { ...d, status: 'verified' } : d))
      showActivity(`Document Verified · ${verifyModal.staffName} (ID #${verifyModal.staffId})`)
      setVerifyModal(null)
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to verify')
      setVerifyModal(p => ({ ...p, confirming: false }))
    }
  }

  function openDocVerifyModal() {
    setDocVerifyModal({
      staffName: currentUser.name || currentUser.email || '',
      staffId: '',
      staffType: currentUser.role || '',
      confirming: false,
    })
  }

  async function confirmDocVerify() {
    if (!docVerifyModal) return
    if (!docVerifyModal.staffName.trim()) return alert('Please enter staff name')
    if (!docVerifyModal.staffId.trim())   return alert('Please enter staff ID')
    if (!docVerifyModal.staffType.trim()) return alert('Please enter staff type / role')
    setDocVerifyModal(p => ({ ...p, confirming: true }))
    try {
      const res = await axios.patch(`/api/orders/${id}/verify`)
      setOrder(prev => ({ ...prev, ...res.data }))
      setDocVerifyModal(null)
      showActivity(`Documents Verified → PDI Stage · ${docVerifyModal.staffName} (${docVerifyModal.staffType}, ID #${docVerifyModal.staffId})`)
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to advance order')
      setDocVerifyModal(p => ({ ...p, confirming: false }))
    }
  }

  async function advanceStep(toStep) {
    const label = DELIVERY_STEPS[toStep] || `Step ${toStep}`
    if (!window.confirm(`Mark "${label}" as the current delivery stage?`)) return
    setAdvancingStep(toStep)
    try {
      const r = await axios.patch(`/api/orders/${id}/step`, { delivery_step: toStep })
      setOrder(prev => ({ ...prev, ...r.data }))
      showActivity(`Delivery Stage → ${label}`)
    } catch (err) { alert(err.response?.data?.error || 'Failed to advance stage') }
    finally { setAdvancingStep(null) }
  }

  function handleEditBooking() {
    navigate('/book', {
      state: {
        vehicle: {
          id: order.vehicle_id,
          model: order.vehicle_model || 'Vehicle',
          image_url: order.vehicle_image_url || null,
          price: order.vehicle_price || order.amount || 0,
          registration_number: order.registration_number || '',
        },
        color: order.colour || '',
        fuelType: 'Petrol',
        transmission: 'Manual',
        editOrderId: order.id,
        prefill: {
          customerName: order.customer_name || '',
          phone: order.phone || '',
          deliveryType: order.delivery_type || 'home',
          address: order.address || '',
          city: order.city || '',
          zipCode: order.zip_code || '',
          pickupDate: order.pickup_date ? new Date(order.pickup_date).toISOString().split('T')[0] : '',
          pickupTime: order.pickup_time || '',
          showroom: order.showroom || '',
        },
      },
    })
  }

  async function handleConfirmBooking() {
    setConfirming(true)
    try {
      const res = await axios.patch(`/api/orders/${id}/status`, { status: 'active' })
      setOrder(prev => ({ ...prev, ...res.data }))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to confirm booking')
    } finally {
      setConfirming(false)
    }
  }

  function openSaveModal() {
    setSaveModal({
      staffName: currentUser.name || currentUser.email || '',
      staffId: '',
      staffType: currentUser.role || '',
      confirming: false,
    })
  }

  async function confirmSave() {
    if (!saveModal) return
    if (!saveModal.staffName.trim()) return alert('Please enter staff name')
    if (!saveModal.staffId.trim())   return alert('Please enter staff ID')
    if (!saveModal.staffType.trim()) return alert('Please enter staff type / role')
    setSaveModal(p => ({ ...p, confirming: true }))
    setSaving(true)
    try {
      const res = await axios.patch(`/api/orders/${id}/status`, {
        status: editStatus,
        payment_status: editPayment,
        assigned_staff: editAssignedStaff || null,
      })
      setOrder(prev => ({ ...prev, ...res.data }))
      setEditing(false)
      showActivity(`Status updated · ${saveModal.staffName} (${saveModal.staffType}, ID #${saveModal.staffId})`)
      setSaveModal(null)
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update order')
      setSaveModal(p => ({ ...p, confirming: false }))
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-[#1a3a6b] border-t-transparent" />
    </div>
  )
  if (!order) return null

  const scheduleAllowed = canScheduleDelivery(order) && (isOwner || isStaff)

  return (
    <div className="space-y-6 relative">
      {/* Activity Popup — who performed the action */}
      {activityPopup && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setActivityPopup(null)} />
          <div className="relative w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden">
            <div className="bg-[#1a3a6b] px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-300" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                <span className="text-[10px] font-bold text-blue-200 uppercase tracking-widest">Action Recorded</span>
              </div>
              <button onClick={() => setActivityPopup(null)} className="text-white/60 hover:text-white text-sm leading-none">✕</button>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-[#e6f0fa] flex items-center justify-center shrink-0">
                  <span className="text-xs font-extrabold text-[#1a3a6b]">{initials(currentUser.name || currentUser.email || 'S')}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 truncate">{currentUser.name || currentUser.email || 'Staff'}</p>
                  <p className="text-[10px] text-gray-400 font-medium">{currentUser.role} · ID #{currentUser.id}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-emerald-50 rounded-xl px-3 py-2">
                <svg className="w-3.5 h-3.5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                <p className="text-xs font-semibold text-emerald-700 truncate">{activityPopup.action}</p>
              </div>
              <p className="text-[10px] text-gray-400 mt-2 text-right font-medium">{activityPopup.time}</p>
            </div>
          </div>
        </div>
      )}

      {/* ── Verify Document Modal ── */}
      {verifyModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !verifyModal.confirming && setVerifyModal(null)} />
          {/* Modal */}
          <div className="relative w-full max-w-sm mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-[#1a3a6b] px-6 py-5 flex items-center justify-between">
              <div>
                <p className="text-white font-bold text-base">Verify Document</p>
                <p className="text-blue-200 text-xs mt-0.5">Confirm staff identity before verifying</p>
              </div>
              <button onClick={() => !verifyModal.confirming && setVerifyModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-sm transition-colors">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Staff Name */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff Name</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  <input
                    type="text"
                    value={verifyModal.staffName}
                    onChange={e => setVerifyModal(p => ({ ...p, staffName: e.target.value }))}
                    placeholder="Enter your full name"
                    disabled={verifyModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Staff ID */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff ID</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2"/></svg>
                  <input
                    type="text"
                    value={verifyModal.staffId}
                    onChange={e => setVerifyModal(p => ({ ...p, staffId: e.target.value }))}
                    placeholder="Enter your staff ID"
                    disabled={verifyModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Confirm button */}
              <div className="flex gap-3 pt-1">
                <button onClick={() => !verifyModal.confirming && setVerifyModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
                  disabled={verifyModal.confirming}>
                  Cancel
                </button>
                <button onClick={confirmVerify} disabled={verifyModal.confirming}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: '#1a3a6b' }}>
                  {verifyModal.confirming ? 'Verifying...' : '✓ Confirm Verify'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Save Changes Confirmation Modal ── */}
      {saveModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !saveModal.confirming && setSaveModal(null)} />
          <div className="relative w-full max-w-sm mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-[#1a3a6b] px-6 py-5 flex items-center justify-between">
              <div>
                <p className="text-white font-bold text-base">Confirm Status Update</p>
                <p className="text-blue-200 text-xs mt-0.5">Verify your identity before saving changes</p>
              </div>
              <button onClick={() => !saveModal.confirming && setSaveModal(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white text-sm transition-colors">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Summary pill */}
              <div className="flex gap-2 flex-wrap">
                <span className="px-3 py-1 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-full border border-blue-100">
                  Status → {editStatus.charAt(0).toUpperCase() + editStatus.slice(1)}
                </span>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100">
                  Payment → {editPayment.charAt(0).toUpperCase() + editPayment.slice(1)}
                </span>
              </div>

              {/* Staff Name */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff Name</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  <input type="text" value={saveModal.staffName}
                    onChange={e => setSaveModal(p => ({ ...p, staffName: e.target.value }))}
                    placeholder="Enter your full name" disabled={saveModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Staff ID */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff ID</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2"/></svg>
                  <input type="text" value={saveModal.staffId}
                    onChange={e => setSaveModal(p => ({ ...p, staffId: e.target.value }))}
                    placeholder="Enter your staff ID" disabled={saveModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Staff Type */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff Type / Role</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                  <input type="text" value={saveModal.staffType}
                    onChange={e => setSaveModal(p => ({ ...p, staffType: e.target.value }))}
                    placeholder="e.g. Admin, Manager, Staff" disabled={saveModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-1">
                <button onClick={() => !saveModal.confirming && setSaveModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                  disabled={saveModal.confirming}>
                  Cancel
                </button>
                <button onClick={confirmSave} disabled={saveModal.confirming}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: '#1a3a6b' }}>
                  {saveModal.confirming ? 'Saving...' : '✓ Confirm Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Document Verification Completed Modal ── */}
      {docVerifyModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => !docVerifyModal.confirming && setDocVerifyModal(null)} />
          <div className="relative w-full max-w-sm mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="bg-[#1a3a6b] px-6 py-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white font-bold text-base">Document Verification Completed</p>
                  <p className="text-blue-200 text-xs mt-0.5">Confirm to advance order to PDI stage</p>
                </div>
                <button onClick={() => !docVerifyModal.confirming && setDocVerifyModal(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors">
                  ✕
                </button>
              </div>
              {/* Journey preview */}
              <div className="flex items-center gap-2 mt-4 bg-white/10 rounded-xl px-4 py-2.5">
                <span className="text-[11px] font-bold text-blue-200 uppercase tracking-wider">Verification</span>
                <svg className="w-4 h-4 text-emerald-300 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 7l5 5-5 5"/></svg>
                <span className="text-[11px] font-bold text-white uppercase tracking-wider">PDI</span>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Staff Name */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff Name</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  <input type="text" value={docVerifyModal.staffName}
                    onChange={e => setDocVerifyModal(p => ({ ...p, staffName: e.target.value }))}
                    placeholder="Enter your full name" disabled={docVerifyModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Staff ID */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff ID</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2"/></svg>
                  <input type="text" value={docVerifyModal.staffId}
                    onChange={e => setDocVerifyModal(p => ({ ...p, staffId: e.target.value }))}
                    placeholder="Enter your staff ID" disabled={docVerifyModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Staff Type */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Staff Type / Role</label>
                <div className="relative">
                  <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>
                  <input type="text" value={docVerifyModal.staffType}
                    onChange={e => setDocVerifyModal(p => ({ ...p, staffType: e.target.value }))}
                    placeholder="e.g. Admin, Manager, Staff" disabled={docVerifyModal.confirming}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] disabled:opacity-60" />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-3 pt-1">
                <button onClick={() => !docVerifyModal.confirming && setDocVerifyModal(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                  disabled={docVerifyModal.confirming}>
                  Cancel
                </button>
                <button onClick={confirmDocVerify} disabled={docVerifyModal.confirming}
                  className="flex-1 py-2.5 rounded-xl text-white text-sm font-bold hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: '#1a3a6b' }}>
                  {docVerifyModal.confirming ? 'Advancing...' : '✓ Confirm & Advance to PDI'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSchedule && (
        <ScheduleModal
          order={order}
          onClose={() => setShowSchedule(false)}
          onSaved={updated => { setOrder(prev => ({ ...prev, ...updated })); setShowSchedule(false) }}
        />
      )}

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-gray-400 font-medium">
        <Link to="/orders" className="hover:text-[#1a3a6b] transition-colors">Orders</Link>
        <span>›</span>
        <span className="text-gray-600 font-semibold">#ORD-{String(order.id).padStart(4, '0')}</span>
      </div>

      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[32px] font-bold text-gray-900 leading-tight">{order.customer_name}</h2>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-xs text-gray-400 font-semibold">Order #ORD-{String(order.id).padStart(4, '0')}</span>
            {order.current_department && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full text-[10px] font-bold">
                {order.current_department}
              </span>
            )}
            {order.assigned_staff && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded-full text-[10px] font-bold border border-indigo-100">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                {order.assigned_staff}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isOwner && !isStaff && order.status === 'pending' && (
            <button
              onClick={handleConfirmBooking}
              disabled={confirming}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-60"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              {confirming ? 'Confirming...' : 'Confirm Booking'}
            </button>
          )}
          {isStaff && (
            <button
              onClick={() => setShowSchedule(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {order.pickup_date ? 'Reschedule Delivery' : 'Schedule Delivery'}
            </button>
          )}
        </div>
      </div>

      {/* Edit Status Bar — always visible for staff */}
      {isStaff && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-4 flex-wrap">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Order Status</label>
            <select value={editStatus} onChange={e => setEditStatus(e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#1a3a6b]">
              {[
                { value: 'pending',     label: 'Booking Pending' },
                { value: 'active',      label: 'Booking Confirmed' },
                { value: 'processing',  label: 'PDI In Progress' },
                { value: 'completed',   label: 'Ready for Delivery' },
                { value: 'delivered',   label: 'Vehicle Delivered' },
                { value: 'cancelled',   label: 'Cancelled' },
                { value: 'blocked',     label: 'On Hold' },
              ].map(s =>
                <option key={s.value} value={s.value}>{s.label}</option>
              )}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Payment Status</label>
            <select value={editPayment} onChange={e => setEditPayment(e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#1a3a6b]">
              {['pending','completed','partial','failed'].map(s =>
                <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
              )}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Assigned Staff</label>
            <div className="relative">
              <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-indigo-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
              <input type="text" value={editAssignedStaff} readOnly
                className="bg-indigo-50 border border-indigo-100 rounded-lg pl-8 pr-3 py-2 text-xs font-bold text-indigo-700 w-44 cursor-default select-none" />
            </div>
          </div>
          {/* Save Changes */}
          <div className="ml-auto">
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">&nbsp;</label>
            <button onClick={openSaveModal} disabled={saving}
              className="flex items-center gap-2 px-5 py-2 bg-[#1a3a6b] text-white rounded-lg text-xs font-bold hover:bg-[#152e55] disabled:opacity-60 transition-colors shadow-sm">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* Delivery Scheduled Banner */}
      {order.pickup_date && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-6 py-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-emerald-800">Delivery Scheduled</p>
            <p className="text-xs text-emerald-600 mt-0.5">
              {fmt(order.pickup_date)} at {order.pickup_time}
              {order.address ? ` · ${order.address}${order.city ? ', ' + order.city : ''}` : ''}
            </p>
          </div>
          {scheduleAllowed && (
            <button onClick={() => setShowSchedule(true)}
              className="text-xs text-emerald-700 font-bold hover:underline">
              Change
            </button>
          )}
        </div>
      )}

      {/* Pending Booking Banner — customer action required */}
      {isOwner && !isStaff && order.status === 'pending' && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-6 py-4 flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold text-amber-800">Booking Pending Confirmation</p>
            <p className="text-xs text-amber-600 mt-0.5">Please confirm your booking to proceed with processing.</p>
          </div>
          <button
            onClick={handleConfirmBooking}
            disabled={confirming}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-colors disabled:opacity-60 shrink-0"
          >
            {confirming ? 'Confirming...' : 'Confirm Now'}
          </button>
        </div>
      )}

      {/* Order Journey / Workflow Progress */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-sm font-bold text-gray-800">Order Journey</h3>
            <p className="text-xs text-gray-400 mt-0.5">Live progress through each stage</p>
          </div>
          {order.status === 'delivered' && (
            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-100">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Delivered
            </span>
          )}
        </div>

        <div className="relative">
          {/* Progress line */}
          <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-100" style={{ marginLeft: '10%', marginRight: '10%' }} />

          <div className="relative flex justify-between">
            {WORKFLOW_STAGES.map((stage, i) => {
              const status = getStageStatus(stage, order.current_department, order.status)
              return (
                <div key={stage} className="flex flex-col items-center gap-3" style={{ width: '22%' }}>
                  {/* Connector fill */}
                  {i > 0 && (
                    <div className={`absolute top-5 h-0.5 transition-all ${
                      getStageStatus(WORKFLOW_STAGES[i-1], order.current_department, order.status) === 'done'
                        ? 'bg-[#1a3a6b]' : 'bg-gray-100'
                    }`}
                    style={{
                      left: `calc(${(i-1) * 33}% + 11%)`,
                      width: '33%',
                      zIndex: 0
                    }} />
                  )}
                  {/* Circle */}
                  <div className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                    status === 'done'   ? 'bg-[#1a3a6b] border-[#1a3a6b] text-white' :
                    status === 'active' ? 'bg-white border-[#1a3a6b] text-[#1a3a6b]' :
                                         'bg-white border-gray-200 text-gray-300'
                  }`}>
                    {status === 'done' ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      STAGE_ICONS[stage]
                    )}
                  </div>
                  {/* Label + verified-by */}
                  <div className="text-center">
                    <p className={`text-[11px] font-bold ${status !== 'pending' ? 'text-gray-800' : 'text-gray-400'}`}>{stage}</p>
                    <p className={`text-[9px] font-semibold mt-0.5 ${
                      status === 'done'   ? 'text-emerald-600' :
                      status === 'active' ? 'text-[#1a3a6b]' : 'text-gray-300'
                    }`}>
                      {status === 'done' ? 'Completed' : status === 'active' ? 'In Progress' : 'Pending'}
                    </p>
                    {stage === 'Verification' && status === 'done' && order.verified_by_name && (
                      <p className="text-[9px] text-gray-400 mt-0.5 font-medium">{order.verified_by_name}</p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* ── Customer Delivery Stages ── */}
      {isStaff && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-bold text-gray-800">Customer Delivery Stages</h3>
              <p className="text-xs text-gray-400 mt-0.5">Live status visible on the customer's tracking page</p>
            </div>
            <span className="px-2.5 py-1 bg-[#e6f0fa] text-[#1a3a6b] text-[10px] font-bold rounded-full">
              Stage {order.delivery_step ?? 0} / {DELIVERY_STEPS.length - 1}
            </span>
          </div>
          <div className="space-y-2">
            {DELIVERY_STEPS.map((label, i) => {
              const cur = order.delivery_step ?? 0
              const done    = i < cur
              const active  = i === cur
              const isNext  = i === cur + 1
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
                  {/* Status badge */}
                  {done   && <span className="text-[10px] text-emerald-600 font-bold shrink-0">Done</span>}
                  {active && <span className="text-[10px] text-[#1a3a6b] font-bold animate-pulse shrink-0">Current</span>}
                  {/* Advance button — shown for stages that need manual admin action */}
                  {isStaff && isNext && i >= 3 && (
                    <button
                      onClick={() => advanceStep(i)}
                      disabled={advancingStep !== null}
                      className="ml-2 px-3 py-1.5 bg-[#1a3a6b] text-white rounded-lg text-[10px] font-bold hover:bg-[#152e55] disabled:opacity-60 transition-colors shrink-0"
                    >
                      {advancingStep === i ? '...' : `Mark ${label}`}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Detail Cards */}
      <div className="grid grid-cols-2 gap-5">
        {/* Order Info */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-[#e6f0fa] flex items-center justify-center">
              <svg className="w-5 h-5 text-[#1a3a6b]" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-bold text-gray-800">Customer & Order</h4>
              <p className="text-[10px] text-gray-400">Booking details</p>
            </div>
          </div>
          <div className="space-y-3.5">
            {[
              { label: 'Full Name',      value: order.customer_name },
              { label: 'Phone',          value: order.phone || '—' },
              { label: 'Vehicle',        value: `${order.vehicle_model || '—'} ${order.registration_number ? `(${order.registration_number})` : ''}` },
              { label: 'Colour',         value: order.colour || '—' },
            ].map(item => (
              <div key={item.label}>
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">{item.label}</p>
                <p className={`text-sm font-semibold text-gray-800 ${item.capitalize ? 'capitalize' : ''}`}>{item.value}</p>
              </div>
            ))}
            {/* Vehicle Status */}
            {order.vehicle_status && (
              <div>
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-1">Vehicle Status</p>
                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold capitalize ${
                  order.vehicle_status === 'booked'   ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                  order.vehicle_status === 'blocked'  ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                                                        'bg-emerald-50 text-emerald-700 border border-emerald-100'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                    order.vehicle_status === 'booked'  ? 'bg-indigo-500' :
                    order.vehicle_status === 'blocked' ? 'bg-rose-500'   : 'bg-emerald-500'
                  }`} />
                  {order.vehicle_status}
                </span>
              </div>
            )}
            {[
              { label: 'Delivery Type',  value: order.delivery_type || 'Home', capitalize: true },
              { label: 'Booking Date',   value: fmt(order.created_at) },
              { label: 'Payment Status', value: order.payment_status || '—', capitalize: true },
            ].map(item => (
              <div key={item.label}>
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">{item.label}</p>
                <p className={`text-sm font-semibold text-gray-800 ${item.capitalize ? 'capitalize' : ''}`}>{item.value}</p>
              </div>
            ))}
            <div>
              <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Amount</p>
              <p className="text-lg font-extrabold text-[#1a3a6b]">₹{parseFloat(order.amount || 0).toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        {/* Delivery Details */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-bold text-gray-800">Delivery Details</h4>
              <p className="text-[10px] text-gray-400">Scheduled delivery information</p>
            </div>
          </div>

          {order.pickup_date ? (
            <div className="space-y-3.5">
              <div>
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Delivery Date</p>
                <p className="text-sm font-bold text-gray-800">{fmt(order.pickup_date)}</p>
              </div>
              <div>
                <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Time Slot</p>
                <p className="text-sm font-bold text-gray-800">{order.pickup_time}</p>
              </div>
              {order.address && (
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Delivery Address</p>
                  <p className="text-sm font-semibold text-gray-800">{order.address}{order.city ? `, ${order.city}` : ''}</p>
                </div>
              )}
              {order.showroom && (
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Showroom</p>
                  <p className="text-sm font-semibold text-gray-800">{order.showroom}</p>
                </div>
              )}
              {order.colour && (
                <div>
                  <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Colour</p>
                  <p className="text-sm font-semibold text-gray-800 flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full inline-block shrink-0 border border-gray-200" style={{ backgroundColor: colorHex(order.colour) }} />
                    {order.colour}
                  </p>
                </div>
              )}
              {scheduleAllowed && (
                <div className="flex flex-col gap-2 mt-2">
                  <button onClick={() => setShowSchedule(true)}
                    className="w-full border border-emerald-200 text-emerald-700 rounded-lg py-2.5 text-xs font-bold hover:bg-emerald-50 transition-colors">
                    Change Date / Time
                  </button>
                  <button onClick={handleEditBooking}
                    className="w-full border border-[#1a3a6b] text-[#1a3a6b] rounded-lg py-2.5 text-xs font-bold hover:bg-[#e6f0fa] transition-colors">
                    Update Booking Details
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                <svg className="w-6 h-6 text-gray-300" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-gray-500">No delivery scheduled yet</p>
              {scheduleAllowed ? (
                <>
                  <p className="text-[10px] text-gray-400 mt-1 mb-4">Your vehicle is ready. Pick a date and time.</p>
                  <div className="flex flex-col gap-2 w-full">
                    <button onClick={() => setShowSchedule(true)}
                      className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors">
                      Schedule Now
                    </button>
                    <button onClick={handleEditBooking}
                      className="px-5 py-2.5 border border-gray-200 text-gray-600 rounded-lg text-xs font-bold hover:bg-gray-50 transition-colors">
                      Update Booking Details
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-[10px] text-gray-400 mt-1">Available once PDI inspection is complete.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Documents */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center">
            <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-800">Customer Documents</h4>
            <p className="text-[10px] text-gray-400">
              {docs.length === 0 ? 'No documents uploaded yet' : `${docs.filter(d => d.status === 'verified').length} of ${docs.length} verified`}
            </p>
          </div>
        </div>

        {docs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center mb-2">
              <svg className="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <p className="text-xs text-gray-400">Customer hasn't uploaded documents yet</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {docs.map(doc => {
              const isImg = /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.file_url || '')
              const label = (doc.type || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
              return (
                <div key={doc.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                  {/* Preview / icon */}
                  <div className="w-10 h-10 rounded-lg border border-gray-200 bg-white overflow-hidden shrink-0 flex items-center justify-center">
                    {isImg
                      ? <img src={doc.file_url} alt={label} className="w-full h-full object-cover" />
                      : <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                    }
                  </div>
                  {/* Label + status */}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-800">{label}</p>
                    <span className={`text-[10px] font-semibold ${
                      doc.status === 'verified' ? 'text-emerald-600' :
                      doc.status === 'failed'   ? 'text-red-500' : 'text-yellow-600'
                    }`}>{doc.status === 'verified' ? '✓ Verified' : doc.status === 'failed' ? '✗ Failed' : '⏳ Pending'}</span>
                  </div>
                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <a href={doc.file_url} target="_blank" rel="noreferrer"
                      className="px-2.5 py-1.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-lg hover:bg-blue-100 transition-colors">
                      View
                    </a>
                    <a href={doc.file_url} download
                      className="px-2.5 py-1.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg hover:bg-gray-200 transition-colors">
                      Download
                    </a>
                    {isStaff && doc.status !== 'verified' && (
                      <button onClick={() => openVerifyModal(doc.id)}
                        className="px-2.5 py-1.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-lg hover:bg-emerald-100 transition-colors">
                        Verify
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Document Verification Completed CTA */}
        {isStaff && order.current_department === 'Verification' && docs.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <button
              onClick={openDocVerifyModal}
              className="w-full flex items-center justify-center gap-2 py-3 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-xl text-sm font-bold transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              Document Verification Completed → Advance to PDI
            </button>
            <p className="text-[10px] text-gray-400 text-center mt-1.5">This will move the order to the PDI stage</p>
          </div>
        )}
      </div>
    </div>
  )
}
