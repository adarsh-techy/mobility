import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

/* ── helpers ── */
const COLOR_HEX = {
  white: '#f5f5f5', pearl: '#f0f0f0', glacier: '#e8eff5', ivory: '#fffff0',
  black: '#1a1a1a', midnight: '#0d0d0d', jet: '#1c1c1c',
  silver: '#c0c0c0', metallic: '#b0b8c0', chrome: '#d4d4d4',
  red: '#c0392b', flame: '#e74c3c', crimson: '#a93226', maroon: '#800000',
  blue: '#1a3a6b', navy: '#001f5b', ocean: '#2980b9', royal: '#2471a3', sky: '#5dade2',
  grey: '#95a5a6', granite: '#6d7f8e', steel: '#808b96', charcoal: '#374151',
  green: '#27ae60', forest: '#1e8449', teal: '#16a085', olive: '#6b8e23',
  orange: '#e67e22', amber: '#f39c12', brown: '#8b4513', gold: '#d4ac0d',
  purple: '#8e44ad', violet: '#7d3c98',
}
function colorHex(name = '') {
  const lower = name.toLowerCase()
  for (const [k, v] of Object.entries(COLOR_HEX)) {
    if (lower.includes(k)) return v
  }
  return '#d1d5db'
}
function fmt(n) {
  return n ? '₹' + Number(n).toLocaleString('en-IN') : 'Price on request'
}
function getColors(v) {
  try { return Array.isArray(v.colors) ? v.colors : JSON.parse(v.colors || '[]') } catch { return [] }
}

const SHOWROOMS = ['QNL Kochi – MG Road', 'QNL Ernakulam', 'QNL Thrissur', 'QNL Calicut']
const TIMES = ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM']

function VehiclePlaceholder() {
  return (
    <div className="bg-gradient-to-br from-slate-50 to-blue-50/40 h-44 flex items-center justify-center">
      <svg xmlns="http://www.w3.org/2000/svg" className="w-14 h-10 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
      </svg>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   STEP 1 — Vehicle Picker
═══════════════════════════════════════════════════════════ */
function VehiclePicker({ initial, onSelect }) {
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [picked, setPicked] = useState(initial || null)
  const [selections, setSelections] = useState({})

  useEffect(() => {
    axios.get('/api/vehicles?status=available')
      .then(r => {
        const list = r.data
        const init = {}
        list.forEach(v => {
          const colors = getColors(v)
          init[v.id] = {
            color: (initial?.id === v.id ? initial.color : null) || colors[0] || '',
            fuelType: (initial?.id === v.id ? initial.fuelType : null) || v.fuel_type || 'Petrol',
            transmission: (initial?.id === v.id ? initial.transmission : null) || v.transmission || 'Manual',
          }
        })
        setSelections(init)
        setVehicles(list)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function setSel(vId, field, val) {
    setSelections(p => ({ ...p, [vId]: { ...p[vId], [field]: val } }))
  }

  const types = ['All', ...Array.from(new Set(vehicles.map(v => v.type).filter(Boolean)))]
  const filtered = vehicles.filter(v =>
    (typeFilter === 'All' || v.type === typeFilter) &&
    (!search || v.model?.toLowerCase().includes(search.toLowerCase()))
  )

  function confirmPick() {
    if (!picked) return
    const sel = selections[picked.id] || {}
    onSelect({ ...picked, _sel: sel })
  }

  return (
    <div className="space-y-5">
      {/* Step indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[#1a3a6b] text-white text-xs font-bold flex items-center justify-center">1</div>
          <span className="text-sm font-bold text-[#1a3a6b]">Choose Vehicle</span>
        </div>
        <div className="flex-1 h-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gray-100 text-gray-400 text-xs font-bold flex items-center justify-center">2</div>
          <span className="text-sm font-semibold text-gray-400">Booking Details</span>
        </div>
      </div>

      {/* Search + filter */}
      <div className="flex flex-wrap gap-3 items-center bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative flex-1 min-w-[180px]">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input type="text" placeholder="Search vehicles..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-4 py-2 text-xs font-medium text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {types.map(t => (
            <button key={t} onClick={() => setTypeFilter(t)}
              className={`px-3 py-2 rounded-lg text-xs font-bold transition-colors ${typeFilter === t ? 'bg-[#1a3a6b] text-white' : 'bg-gray-50 text-gray-500 hover:bg-gray-100 border border-gray-200'}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Vehicle grid */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent mb-3" />
          <p className="text-sm text-gray-400">Loading vehicles...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-semibold text-gray-600 text-sm">No vehicles available</p>
          <p className="text-xs text-gray-400 mt-1">Check back soon for new arrivals.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(v => {
            const colors = getColors(v)
            const sel = selections[v.id] || {}
            const isSelected = picked?.id === v.id
            return (
              <div key={v.id}
                onClick={() => setPicked(v)}
                className={`bg-white rounded-2xl border-2 shadow-sm overflow-hidden flex flex-col cursor-pointer transition-all duration-150
                  ${isSelected ? 'border-[#1a3a6b] shadow-lg ring-2 ring-[#1a3a6b]/10' : 'border-gray-100 hover:border-gray-300 hover:shadow-md'}`}>

                {/* Image */}
                <div className="relative h-44 overflow-hidden bg-gradient-to-br from-slate-50 to-blue-50/40">
                  {v.image_url
                    ? <img src={v.image_url} alt={v.model} className="h-full w-full object-cover" />
                    : <VehiclePlaceholder />
                  }
                  <span className="absolute top-3 left-3 bg-white/90 text-[#1a3a6b] text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm backdrop-blur-sm">
                    {v.type}
                  </span>
                  {isSelected && (
                    <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-[#1a3a6b] flex items-center justify-center shadow-md">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="p-4 flex flex-col gap-3 flex-1">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900 leading-snug">{v.model}</h3>
                      <p className="text-[10px] text-gray-400 mt-0.5">{v.year} · {v.engine || sel.fuelType}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-[#1a3a6b]">{fmt(v.price)}</p>
                      <p className="text-[9px] text-gray-400">Ex-Showroom</p>
                    </div>
                  </div>

                  {/* Color Picker */}
                  {colors.length > 0 && (
                    <div onClick={e => e.stopPropagation()}>
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">
                        Colour — <span className="text-gray-700 normal-case font-semibold">{sel.color || '—'}</span>
                      </p>
                      <div className="flex gap-2 flex-wrap">
                        {colors.map(c => (
                          <button key={c} type="button" onClick={() => setSel(v.id, 'color', c)} title={c}
                            className={`w-6 h-6 rounded-full border-2 transition-all ${sel.color === c ? 'border-[#1a3a6b] scale-110 shadow-md' : 'border-transparent hover:border-gray-300'}`}
                            style={{ backgroundColor: colorHex(c) }} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Fuel + Gearbox */}
                  <div className="grid grid-cols-2 gap-2" onClick={e => e.stopPropagation()}>
                    <div>
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Fuel</p>
                      <div className="relative">
                        <select value={sel.fuelType} onChange={e => setSel(v.id, 'fuelType', e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                          {['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG'].map(f => <option key={f}>{f}</option>)}
                        </select>
                        <svg className="fill-current h-3 w-3 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                      </div>
                    </div>
                    <div>
                      <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">Gearbox</p>
                      <div className="relative">
                        <select value={sel.transmission} onChange={e => setSel(v.id, 'transmission', e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-gray-700 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                          {['Manual', 'Automatic', 'AMT', 'CVT', 'DCT'].map(t => <option key={t}>{t}</option>)}
                        </select>
                        <svg className="fill-current h-3 w-3 text-gray-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                      </div>
                    </div>
                  </div>

                  {/* Select button */}
                  <button
                    type="button"
                    onClick={e => { e.stopPropagation(); setPicked(v) }}
                    className={`mt-auto w-full py-2.5 rounded-xl text-xs font-bold transition-colors
                      ${isSelected ? 'bg-[#1a3a6b] text-white' : 'border border-[#1a3a6b] text-[#1a3a6b] hover:bg-[#e6f0fa]'}`}>
                    {isSelected ? '✓ Selected' : 'Select this Vehicle'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Sticky footer — proceed */}
      {picked && (
        <div className="sticky bottom-4 z-10">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xl px-5 py-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0">
              {picked.image_url
                ? <img src={picked.image_url} alt={picked.model} className="w-full h-full object-cover" />
                : <VehiclePlaceholder />
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-900 truncate">{picked.model}</p>
              <p className="text-xs text-gray-400">{fmt(picked.price)}</p>
            </div>
            <button onClick={confirmPick}
              className="px-6 py-3 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-xl text-sm font-bold transition-colors shadow-sm flex items-center gap-2 shrink-0">
              Book Now
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   STEP 2 — Booking Form
═══════════════════════════════════════════════════════════ */
function BookingForm({ vehicle, onBack, editOrderId, prefill }) {
  const navigate = useNavigate()
  const isEdit = !!editOrderId

  const colors = getColors(vehicle)
  const sel = vehicle._sel || {}

  const [color, setColor] = useState(sel.color || prefill?.colour || '')
  const [fuelType, setFuelType] = useState(sel.fuelType || 'Petrol')
  const [transmission, setTransmission] = useState(sel.transmission || 'Manual')

  const user = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()

  const [form, setForm] = useState({
    customerName: prefill?.customerName || user.name || '',
    phone:        prefill?.phone || '',
    deliveryType: prefill?.deliveryType || 'home',
    address:      prefill?.address || '',
    city:         prefill?.city || '',
    zipCode:      prefill?.zipCode || '',
    pickupDate:   prefill?.pickupDate || '',
    pickupTime:   prefill?.pickupTime || '',
    showroom:     prefill?.showroom || '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  const f = field => val => setForm(p => ({ ...p, [field]: val }))

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    try {
      if (isEdit) {
        await axios.patch(`/api/orders/${editOrderId}/booking-details`, {
          delivery_type: form.deliveryType,
          address: form.address || null,
          city: form.city || null,
          zip_code: form.zipCode || null,
          phone: form.phone || null,
          pickup_date: form.pickupDate || null,
          pickup_time: form.pickupTime || null,
          showroom: form.showroom || null,
          colour: color || null,
        })
      } else {
        await axios.post('/api/orders', {
          customer_name: form.customerName,
          vehicle_id: vehicle.id,
          amount: vehicle.price || 0,
          colour: color,
          delivery_type: form.deliveryType,
          address: form.address || null,
          city: form.city || null,
          zip_code: form.zipCode || null,
          phone: form.phone || null,
          pickup_date: form.pickupDate || null,
          pickup_time: form.pickupTime || null,
          showroom: form.showroom || null,
        })
      }
      setSuccess(true)
    } catch (err) {
      alert(err.response?.data?.error || (isEdit ? 'Update failed.' : 'Booking failed.') + ' Please try again.')
    } finally {
      setSubmitting(false)
    }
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
          <h3 className="text-xl font-bold text-gray-900">{isEdit ? 'Booking Updated!' : 'Booking Confirmed!'}</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-xs">
            {isEdit
              ? 'Your booking details have been updated successfully.'
              : 'Your booking is under verification. Our team will contact you shortly.'}
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => navigate(isEdit ? `/orders/${editOrderId}` : '/orders')}
            className="px-5 py-2.5 bg-[#1a3a6b] text-white rounded-xl text-xs font-bold shadow-sm">
            {isEdit ? 'Back to Order' : 'View My Orders'}
          </button>
          {!isEdit && (
            <button onClick={() => navigate('/showroom')}
              className="px-5 py-2.5 border border-gray-200 text-gray-500 rounded-xl text-xs font-bold hover:bg-gray-50 transition-colors">
              Back to Showroom
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Step indicator */}
      {!isEdit && (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-gray-200 text-gray-400 text-xs font-bold flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-gray-400">Choose Vehicle</span>
          </div>
          <div className="flex-1 h-px bg-[#1a3a6b]" />
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-[#1a3a6b] text-white text-xs font-bold flex items-center justify-center">2</div>
            <span className="text-sm font-bold text-[#1a3a6b]">Booking Details</span>
          </div>
        </div>
      )}

      {/* Selected vehicle card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="bg-[#1a3a6b] px-5 py-3 flex items-center justify-between">
          <p className="text-[10px] font-bold text-blue-200 uppercase tracking-widest">Your Selection</p>
          {!isEdit && (
            <button onClick={onBack} className="text-[10px] font-bold text-blue-300 hover:text-white transition-colors">
              ← Change Vehicle
            </button>
          )}
        </div>
        <div className="flex gap-4 p-4 items-center">
          <div className="w-24 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0">
            {vehicle.image_url
              ? <img src={vehicle.image_url} alt={vehicle.model} className="w-full h-full object-cover" />
              : <VehiclePlaceholder />
            }
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-gray-900">{vehicle.model}</p>
            {vehicle.registration_number && (
              <p className="text-[11px] text-gray-400 font-semibold mt-0.5">{vehicle.registration_number}</p>
            )}
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-semibold">{fuelType}</span>
              <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold">{transmission}</span>
              {color && (
                <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: colorHex(color) }} />
                  {color}
                </span>
              )}
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-sm font-extrabold text-[#1a3a6b]">{fmt(vehicle.price)}</p>
            <p className="text-[9px] text-gray-400">Ex-Showroom</p>
          </div>
        </div>
      </div>

      {/* Booking form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-100 px-5 py-3">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Booking Details</p>
        </div>

        <div className="p-5 space-y-5">
          {/* Name + Phone */}
          <div className={`grid gap-4 ${isEdit ? 'grid-cols-1' : 'grid-cols-2'}`}>
            {!isEdit && (
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Full Name *</label>
                <input type="text" value={form.customerName} onChange={e => f('customerName')(e.target.value)} required
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b]" />
              </div>
            )}
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Phone</label>
              <input type="tel" placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={e => f('phone')(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
            </div>
          </div>

          {/* Colour */}
          {colors.length > 0 && (
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">
                Colour — <span className="text-gray-700 normal-case font-semibold">{color || 'Not selected'}</span>
              </label>
              <div className="flex gap-2 flex-wrap">
                {colors.map(c => (
                  <button key={c} type="button" onClick={() => setColor(c)} title={c}
                    className={`w-7 h-7 rounded-full border-2 transition-all flex items-center justify-center ${color === c ? 'border-[#1a3a6b] scale-110 shadow-md' : 'border-gray-200 hover:border-gray-400'}`}
                    style={{ backgroundColor: colorHex(c) }}>
                    {color === c && (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 drop-shadow" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Fuel + Transmission */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Fuel Type</label>
              <div className="relative">
                <select value={fuelType} onChange={e => setFuelType(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                  {['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG'].map(v => <option key={v}>{v}</option>)}
                </select>
                <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Transmission</label>
              <div className="relative">
                <select value={transmission} onChange={e => setTransmission(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                  {['Manual', 'Automatic', 'AMT', 'CVT', 'DCT'].map(v => <option key={v}>{v}</option>)}
                </select>
                <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
              </div>
            </div>
          </div>

          {/* Delivery Type */}
          <div>
            <label className="block text-[10px] font-bold text-gray-400 uppercase mb-2 tracking-wider">Delivery Type</label>
            <div className="flex gap-3">
              {[['home', 'Home Delivery'], ['showroom', 'Showroom Pickup']].map(([val, label]) => (
                <button key={val} type="button" onClick={() => f('deliveryType')(val)}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold border transition-colors ${form.deliveryType === val ? 'bg-[#1a3a6b] text-white border-[#1a3a6b]' : 'border-gray-200 text-gray-500 hover:border-[#1a3a6b] hover:text-[#1a3a6b]'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {form.deliveryType === 'home' && (
            <div className="space-y-3 border border-gray-100 rounded-xl p-4 bg-gray-50/50">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Delivery Address</label>
                <input type="text" placeholder="House / Flat no., Street" value={form.address} onChange={e => f('address')(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">City</label>
                  <input type="text" placeholder="Kochi" value={form.city} onChange={e => f('city')(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">PIN Code</label>
                  <input type="text" placeholder="682001" value={form.zipCode} onChange={e => f('zipCode')(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                </div>
              </div>
            </div>
          )}

          {form.deliveryType === 'showroom' && (
            <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50">
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Showroom Location</label>
              <div className="relative">
                <select value={form.showroom} onChange={e => f('showroom')(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                  <option value="">Select showroom</option>
                  {SHOWROOMS.map(s => <option key={s}>{s}</option>)}
                </select>
                <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
              </div>
            </div>
          )}

          {/* Date + Time */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Preferred Date</label>
              <input type="date" value={form.pickupDate} onChange={e => f('pickupDate')(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b]" />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1.5 tracking-wider">Preferred Time</label>
              <div className="relative">
                <select value={form.pickupTime} onChange={e => f('pickupTime')(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-800 focus:outline-none focus:border-[#1a3a6b] appearance-none cursor-pointer">
                  <option value="">Any time</option>
                  {TIMES.map(t => <option key={t}>{t}</option>)}
                </select>
                <svg className="fill-current h-3 w-3 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2 border-t border-gray-50">
            {!isEdit && (
              <button type="button" onClick={onBack}
                className="px-5 py-3 border border-gray-200 text-gray-500 rounded-xl text-xs font-bold hover:bg-gray-50 transition-colors">
                ← Back
              </button>
            )}
            <button type="submit" disabled={submitting}
              className="flex-1 py-3 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-xl text-sm font-bold transition-colors shadow-sm disabled:opacity-60">
              {submitting ? (isEdit ? 'Updating...' : 'Submitting...') : (isEdit ? 'Update Booking' : 'Confirm Booking')}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════
   ROOT — orchestrates step 1 → step 2
═══════════════════════════════════════════════════════════ */
export default function BookNow() {
  const { state } = useLocation()
  const navigate  = useNavigate()

  const editOrderId = state?.editOrderId || null
  const prefill     = state?.prefill || null

  // If editing an existing order, the vehicle must come from state
  const [step, setStep]         = useState((editOrderId || state?.vehicle) ? 'form' : 'pick')
  const [vehicle, setVehicle]   = useState(state?.vehicle ? { ...state.vehicle, _sel: { color: state.color || '', fuelType: state.fuelType || 'Petrol', transmission: state.transmission || 'Manual' } } : null)

  function handleSelect(v) {
    setVehicle(v)
    setStep('form')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleBack() {
    setStep('pick')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div>
          <h2 className="text-2xl font-bold text-[#1a3a6b]">{editOrderId ? 'Update Booking' : 'Book Now'}</h2>
          <p className="text-xs text-gray-400 mt-0.5">
            {editOrderId ? 'Edit your booking details below' : step === 'pick' ? 'Select a vehicle to continue' : 'Complete your booking details'}
          </p>
        </div>
      </div>

      {step === 'pick' && (
        <VehiclePicker initial={vehicle} onSelect={handleSelect} />
      )}

      {step === 'form' && vehicle && (
        <BookingForm
          vehicle={vehicle}
          onBack={handleBack}
          editOrderId={editOrderId}
          prefill={prefill}
        />
      )}
    </div>
  )
}
