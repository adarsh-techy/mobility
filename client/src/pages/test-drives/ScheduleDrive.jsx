import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

const COLOR_HEX = {
  white: '#f5f5f5', black: '#1a1a1a', silver: '#c0c0c0', red: '#c0392b',
  blue: '#1a3a6b', navy: '#001f5b', grey: '#95a5a6', green: '#27ae60', orange: '#e67e22',
}
function colorHex(name = '') {
  const lower = name.toLowerCase()
  for (const [k, v] of Object.entries(COLOR_HEX)) {
    if (lower.includes(k)) return v
  }
  return '#d1d5db'
}

const TIME_SLOTS = [
  { label: '9:00 AM',  value: '09:00' },
  { label: '10:00 AM', value: '10:00' },
  { label: '11:00 AM', value: '11:00' },
  { label: '12:00 PM', value: '12:00' },
  { label: '1:00 PM',  value: '13:00' },
  { label: '2:00 PM',  value: '14:00' },
  { label: '3:00 PM',  value: '15:00' },
  { label: '4:00 PM',  value: '16:00' },
  { label: '5:00 PM',  value: '17:00' },
]

export default function ScheduleDrive() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const vehicle = state?.vehicle || null

  const user = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()

  const [form, setForm] = useState({
    customerName: user.name || '',
    phone: '',
    date: '',
    time: '10:00',
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const f = field => val => setForm(p => ({ ...p, [field]: val } ))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!vehicle) { alert('No vehicle selected.'); return }
    if (!form.date) { alert('Please select a date.'); return }
    setSubmitting(true)
    try {
      const scheduledAt = new Date(`${form.date}T${form.time}:00`).toISOString()
      await axios.post('/api/test-drives', {
        customer_name: form.customerName,
        vehicle_id: vehicle.id,
        scheduled_at: scheduledAt,
        phone: form.phone || null,
        notes: form.notes || null,
      })
      setSuccess(true)
    } catch (err) {
      alert(err.response?.data?.error || 'Scheduling failed. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!vehicle) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-sm text-gray-500">No vehicle selected.</p>
        <button onClick={() => navigate('/showroom')} className="px-4 py-2 bg-[#1a3a6b] text-white rounded-lg text-xs font-bold">
          Back to Showroom
        </button>
      </div>
    )
  }

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-5 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">Test Drive Scheduled!</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-xs">We'll confirm your slot and reach out shortly.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate('/showroom')} className="px-5 py-2.5 bg-[#1a3a6b] text-white rounded-xl text-xs font-bold shadow-sm">
            Browse More Vehicles
          </button>
          <button onClick={() => navigate('/orders')} className="px-5 py-2.5 border border-gray-200 text-gray-500 rounded-xl text-xs font-bold hover:bg-gray-50 transition-colors">
            My Orders
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h2 className="text-2xl font-bold text-[#1a3a6b]">Schedule Test Drive</h2>
          <p className="text-xs text-gray-400 mt-0.5">Pick a slot — we'll confirm within 24 hrs</p>
        </div>
      </div>

      {/* Vehicle Summary Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex gap-4 items-center">
        {vehicle.image_url
          ? <img src={vehicle.image_url} alt={vehicle.model} className="w-24 shrink-0 object-cover rounded-xl border border-gray-100" style={{ height: 64 }} />
          : (
            <div className="w-24 shrink-0 bg-gray-100 rounded-xl flex items-center justify-center" style={{ height: 64 }}>
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
              </svg>
            </div>
          )
        }
        <div>
          <p className="text-sm font-bold text-gray-900">{vehicle.model}</p>
          <div className="flex gap-1.5 mt-1.5 flex-wrap">
            {state?.fuelType && (
              <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{state.fuelType}</span>
            )}
            {state?.transmission && (
              <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold">{state.transmission}</span>
            )}
            {state?.color && (
              <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: colorHex(state.color) }} />
                {state.color}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="bg-[#f8f9fa] border-b border-gray-100 px-5 py-3">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Your Details</p>
        </div>
        <div className="p-5 space-y-4">
          {/* Name + Phone */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Full Name *</label>
              <input type="text" value={form.customerName} onChange={e => f('customerName')(e.target.value)} required
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b]" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Phone</label>
              <input type="tel" placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={e => f('phone')(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Preferred Date *</label>
            <input type="date" value={form.date} onChange={e => f('date')(e.target.value)} required
              min={new Date().toISOString().split('T')[0]}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b]" />
          </div>

          {/* Time Slot pills */}
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-2 tracking-wider">Time Slot</label>
            <div className="flex flex-wrap gap-2">
              {TIME_SLOTS.map(slot => (
                <button key={slot.value} type="button" onClick={() => f('time')(slot.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${form.time === slot.value ? 'bg-[#1a3a6b] text-white border-[#1a3a6b]' : 'border-gray-200 text-gray-500 hover:border-[#1a3a6b] hover:text-[#1a3a6b]'}`}>
                  {slot.label}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Notes (optional)</label>
            <textarea value={form.notes} onChange={e => f('notes')(e.target.value)} rows={2}
              placeholder="Any special requests or preferred route..."
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] resize-none" />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2 border-t border-gray-50">
            <button type="button" onClick={() => navigate(-1)}
              className="px-5 py-3 border border-gray-200 text-gray-500 rounded-xl text-xs font-bold hover:bg-gray-50 transition-colors">
              Back
            </button>
            <button type="submit" disabled={submitting}
              className="flex-1 py-3 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-xl text-sm font-bold transition-colors shadow-sm disabled:opacity-60">
              {submitting ? 'Scheduling...' : 'Confirm Test Drive'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
