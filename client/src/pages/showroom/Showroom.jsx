import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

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
  if (!n) return 'Price on request'
  return '₹' + Number(n).toLocaleString('en-IN')
}

function getColors(v) {
  try { return Array.isArray(v.colors) ? v.colors : JSON.parse(v.colors || '[]') } catch { return [] }
}

export default function Showroom() {
  const navigate = useNavigate()
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [selections, setSelections] = useState({})

  useEffect(() => {
    axios.get('/api/vehicles')
      .then(r => {
        const list = r.data
        const init = {}
        list.forEach(v => {
          const colors = getColors(v)
          init[v.id] = {
            color: colors[0] || '',
            fuelType: v.fuel_type || 'Petrol',
            transmission: v.transmission || 'Manual',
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

  function go(path, vehicle) {
    const sel = selections[vehicle.id] || {}
    navigate(path, { state: { vehicle, ...sel } })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-[28px] font-bold text-[#1a3a6b]">Vehicle Showroom</h2>
        <p className="text-sm text-gray-500 mt-0.5">Browse, configure and book your perfect vehicle.</p>
      </div>

      {/* Search + Type Filter */}
      <div className="flex flex-wrap gap-3 items-center bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
        <div className="relative flex-1 min-w-[200px]">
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

      {loading ? (
        <div className="p-20 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
          <p className="text-sm text-gray-400">Loading vehicles...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-20 text-center">
          <p className="font-semibold text-gray-600 text-sm">No vehicles available</p>
          <p className="text-xs text-gray-400 mt-1">Check back soon for new arrivals.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map(v => {
            const colors = getColors(v)
            const sel = selections[v.id] || {}
            return (
              <div key={v.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow duration-200">
                {/* Image */}
                <div className="relative bg-gradient-to-br from-slate-50 to-blue-50/40 h-44 flex items-center justify-center overflow-hidden">
                  {v.image_url
                    ? <img src={v.image_url} alt={v.model} className="h-full w-full object-cover" />
                    : (
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-12 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
                      </svg>
                    )
                  }
                  <span className="absolute top-3 left-3 bg-white/90 text-[#1a3a6b] text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm backdrop-blur-sm">
                    {v.type}
                  </span>
                  <span className={`absolute top-3 right-3 text-white text-[9px] font-bold px-2 py-1 rounded-lg shadow-sm ${v.status === 'booked' ? 'bg-indigo-500' : v.status === 'blocked' ? 'bg-rose-500' : 'bg-emerald-500'}`}>
                    {v.status === 'booked' ? 'BOOKED' : v.status === 'blocked' ? 'BLOCKED' : 'AVAILABLE'}
                  </span>
                </div>

                {/* Body */}
                <div className="p-4 flex flex-col gap-3 flex-1">
                  {/* Model + Price */}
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
                    <div>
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

                  {/* Fuel + Transmission selectors */}
                  <div className="grid grid-cols-2 gap-2">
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

                  {/* Buttons */}
                  <div className="flex gap-2 mt-auto pt-1">
                    {v.status === 'booked' ? (
                      <div className="flex-1 py-2.5 bg-indigo-50 border border-indigo-200 text-indigo-400 rounded-xl text-xs font-bold text-center cursor-not-allowed select-none">
                        Already Booked
                      </div>
                    ) : (
                      <>
                        <button onClick={() => go('/schedule-drive', v)}
                          className="flex-1 py-2.5 border border-[#1a3a6b] text-[#1a3a6b] hover:bg-[#e6f0fa] rounded-xl text-xs font-bold transition-colors">
                          Schedule Drive
                        </button>
                        <button onClick={() => go('/book', v)}
                          className="flex-1 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-xl text-xs font-bold transition-colors shadow-sm">
                          Book Now
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
