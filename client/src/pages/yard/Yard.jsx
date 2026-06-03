import { useEffect, useState } from 'react'
import axios from 'axios'

function formatTime(ts) {
  if (!ts) return null
  return new Date(ts).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

const ChevronDown = () => (
  <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
    <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
  </svg>
)

export default function Yard() {
  const _cu = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canAct = ['Super Admin', 'Admin'].includes(_cu.role)
  const isSuperAdmin = _cu.role === 'Super Admin'
  const [activeTab, setActiveTab] = useState('zones')

  // Yard zones state
  const [yards, setYards] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedYardFilter, setSelectedYardFilter] = useState('All')

  // Vehicle tracking state
  const [vehicles, setVehicles] = useState([])
  const [vehiclesLoading, setVehiclesLoading] = useState(true)
  const [arrivingId, setArrivingId] = useState(null)

  // Add Yard modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [capacity, setCapacity] = useState('')
  const [manager, setManager] = useState('')
  const [status, setStatus] = useState('Active')
  const [submitLoading, setSubmitLoading] = useState(false)

  // Yard detail panel state
  const [selectedYard, setSelectedYard] = useState(null)
  const [yardVehicles, setYardVehicles] = useState([])
  const [yardVehiclesLoading, setYardVehiclesLoading] = useState(false)
  const [showAddVehicle, setShowAddVehicle] = useState(false)
  const [addingVehicle, setAddingVehicle] = useState(false)
  const [addVehicleError, setAddVehicleError] = useState('')
  // Stock-entry form state
  const [stockModel, setStockModel] = useState('')
  const [stockQty, setStockQty] = useState(1)
  const [stockTempNums, setStockTempNums] = useState([''])
  const [stockImage, setStockImage] = useState(null)
  const [stockImagePreview, setStockImagePreview] = useState(null)

  // Edit vehicle state (Super Admin)
  const [editVehicle, setEditVehicle] = useState(null)
  const [editForm, setEditForm] = useState({})
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  // Yard zone edit / delete / bulk state (Super Admin)
  const [editYard, setEditYard] = useState(null)
  const [editYardForm, setEditYardForm] = useState({})
  const [editYardLoading, setEditYardLoading] = useState(false)
  const [editYardError, setEditYardError] = useState('')
  const [deletingYardId, setDeletingYardId] = useState(null)
  const [selectedYardIds, setSelectedYardIds] = useState([])
  const [bulkDeleting, setBulkDeleting] = useState(false)

  useEffect(() => {
    fetchYards()
    fetchVehicles()
  }, [])

  function fetchYards() {
    setLoading(true)
    axios.get('/api/yard')
      .then(res => setYards(res.data))
      .catch(err => console.error('Error fetching yards:', err))
      .finally(() => setLoading(false))
  }

  function fetchVehicles() {
    setVehiclesLoading(true)
    axios.get('/api/yard/vehicles')
      .then(res => setVehicles(res.data))
      .catch(err => console.error('Error fetching yard vehicles:', err))
      .finally(() => setVehiclesLoading(false))
  }

  async function openYardDetail(yard) {
    setSelectedYard(yard)
    setYardVehicles([])
    setShowAddVehicle(false)
    setAddVehicleError('')
    resetStockForm()
    setYardVehiclesLoading(true)
    try {
      const res = await axios.get(`/api/yard/${yard.id}/vehicles`)
      setYardVehicles(res.data)
    } catch (err) {
      console.error('Error fetching yard vehicles:', err)
    } finally {
      setYardVehiclesLoading(false)
    }
  }

  function resetStockForm() {
    setStockModel('')
    setStockQty(1)
    setStockTempNums([''])
    setStockImage(null)
    setStockImagePreview(null)
  }

  function handleStockImageChange(e) {
    const file = e.target.files[0]
    if (!file) return
    setStockImage(file)
    setStockImagePreview(URL.createObjectURL(file))
  }

  function openEditVehicle(v) {
    setEditVehicle(v)
    setEditForm({
      model: v.model || '',
      registration_number: v.registration_number || '',
      status: v.status || 'available',
      color: v.color || '',
      fuel_type: v.fuel_type || '',
      year: v.year || '',
    })
    setEditError('')
  }

  async function handleEditSave(e) {
    e.preventDefault()
    setEditLoading(true)
    setEditError('')
    try {
      const res = await axios.patch(`/api/yard/vehicles/${editVehicle.id}/edit`, editForm)
      setYardVehicles(prev => prev.map(v => v.id === editVehicle.id ? { ...v, ...res.data } : v))
      setEditVehicle(null)
    } catch (err) {
      setEditError(err.response?.data?.error || 'Failed to save changes')
    } finally {
      setEditLoading(false)
    }
  }

  async function handleDeleteVehicle(vehicleId) {
    if (!window.confirm('Permanently delete this vehicle from inventory?')) return
    setDeletingId(vehicleId)
    try {
      await axios.delete(`/api/yard/vehicles/${vehicleId}`)
      setYardVehicles(prev => prev.filter(v => v.id !== vehicleId))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete vehicle')
    } finally {
      setDeletingId(null)
    }
  }

  function handleQtyChange(val) {
    const remaining = (selectedYard?.capacity || 50) - yardVehicles.length
    const maxAllowed = Math.max(1, remaining)
    const qty = Math.max(1, Math.min(maxAllowed, parseInt(val) || 1))
    setStockQty(qty)
    setStockTempNums(prev => {
      const next = Array.from({ length: qty }, (_, i) => prev[i] ?? '')
      return next
    })
  }

  function handleTempNumChange(index, value) {
    setStockTempNums(prev => prev.map((v, i) => i === index ? value.toUpperCase() : v))
  }

  async function handleAddStock(e) {
    e.preventDefault()
    if (!stockModel.trim()) return
    const filled = stockTempNums.filter(t => t.trim())
    if (filled.length === 0) {
      setAddVehicleError('Enter at least one temporary number')
      return
    }
    setAddingVehicle(true)
    setAddVehicleError('')
    try {
      const fd = new FormData()
      fd.append('model', stockModel.trim())
      fd.append('temp_numbers', JSON.stringify(stockTempNums))
      if (stockImage) fd.append('image', stockImage)
      await axios.post(`/api/yard/${selectedYard.id}/add-stock`, fd)
      const res = await axios.get(`/api/yard/${selectedYard.id}/vehicles`)
      setYardVehicles(res.data)
      setShowAddVehicle(false)
      resetStockForm()
    } catch (err) {
      setAddVehicleError(err.response?.data?.error || 'Failed to add vehicles')
    } finally {
      setAddingVehicle(false)
    }
  }

  const locationOptions = ['All', ...Array.from(new Set(yards.map(y => y.location).filter(Boolean)))]

  const filteredYards = yards.filter(y =>
    selectedYardFilter === 'All' || y.location === selectedYardFilter
  )

  async function handleAddYard(e) {
    e.preventDefault()
    if (!name || !location || !capacity) {
      alert('Please fill in Yard Name, Location, and Capacity')
      return
    }
    setSubmitLoading(true)
    try {
      const response = await axios.post('/api/yard', {
        name,
        location,
        capacity: parseInt(capacity),
        manager: manager || undefined,
        status,
      })
      setYards(prev => [...prev, response.data])
      setName(''); setLocation(''); setCapacity(''); setManager(''); setStatus('Active')
      setShowAddModal(false)
    } catch (err) {
      console.error(err)
      alert(err.response?.data?.error || 'Failed to create yard zone')
    } finally {
      setSubmitLoading(false)
    }
  }

  async function handleMarkArrived(orderId) {
    setArrivingId(orderId)
    try {
      await axios.patch(`/api/yard/vehicles/${orderId}/arrive`)
      fetchVehicles()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to record arrival')
    } finally {
      setArrivingId(null)
    }
  }

  function openEditYard(yard) {
    setEditYard(yard)
    setEditYardForm({
      name: yard.name || '',
      location: yard.location || '',
      capacity: yard.capacity || '',
      manager: yard.manager || '',
      status: yard.status || 'Active',
    })
    setEditYardError('')
  }

  async function handleEditYardSave(e) {
    e.preventDefault()
    setEditYardLoading(true)
    setEditYardError('')
    try {
      const res = await axios.patch(`/api/yard/${editYard.id}`, {
        ...editYardForm,
        capacity: parseInt(editYardForm.capacity),
      })
      setYards(prev => prev.map(y => y.id === editYard.id ? res.data : y))
      setEditYard(null)
    } catch (err) {
      setEditYardError(err.response?.data?.error || 'Failed to save changes')
    } finally {
      setEditYardLoading(false)
    }
  }

  async function handleDeleteYard(yardId) {
    if (!window.confirm('Permanently delete this yard zone? Vehicles in this yard will be unassigned.')) return
    setDeletingYardId(yardId)
    try {
      await axios.delete(`/api/yard/${yardId}`)
      setYards(prev => prev.filter(y => y.id !== yardId))
      setSelectedYardIds(prev => prev.filter(id => id !== yardId))
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete yard')
    } finally {
      setDeletingYardId(null)
    }
  }

  function toggleYardSelect(id) {
    setSelectedYardIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  function toggleAllYards() {
    setSelectedYardIds(
      selectedYardIds.length === filteredYards.length ? [] : filteredYards.map(y => y.id)
    )
  }

  async function handleBulkDelete() {
    if (!window.confirm(`Permanently delete ${selectedYardIds.length} yard zone(s)? Vehicles in those yards will be unassigned.`)) return
    setBulkDeleting(true)
    try {
      await Promise.all(selectedYardIds.map(id => axios.delete(`/api/yard/${id}`)))
      setYards(prev => prev.filter(y => !selectedYardIds.includes(y.id)))
      setSelectedYardIds([])
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete some yards')
    } finally {
      setBulkDeleting(false)
    }
  }

  return (
    <div className="space-y-6 relative">
      {/* Heading */}
      <div className="flex flex-col gap-1">
        <h2 className="text-[28px] font-bold text-[#1a3a6b]">Yard Management</h2>
        <p className="text-sm text-gray-500 font-medium">Manage yard zones and track vehicle movement timelines.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {[['zones', 'Yard Zones'], ['vehicles', 'Vehicle Tracking']].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-5 py-2 rounded-lg text-xs font-bold transition-colors ${
              activeTab === key
                ? 'bg-white text-[#1a3a6b] shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'zones' ? (
        <>
          {/* Filter and Add Bar */}
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
            <div className="relative">
              <select
                value={selectedYardFilter}
                onChange={e => setSelectedYardFilter(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-lg pl-4 pr-10 py-2 text-xs font-semibold text-gray-600 appearance-none focus:outline-none focus:border-blue-400 cursor-pointer"
              >
                {locationOptions.map(loc => <option key={loc}>{loc}</option>)}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
                <ChevronDown />
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isSuperAdmin && selectedYardIds.length > 0 && (
                <button
                  onClick={handleBulkDelete}
                  disabled={bulkDeleting}
                  className="flex items-center gap-1.5 px-4 py-2 bg-red-50 hover:bg-red-500 text-red-500 hover:text-white border border-red-200 hover:border-red-500 rounded-lg text-xs font-bold transition-colors disabled:opacity-50"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                  </svg>
                  {bulkDeleting ? 'Deleting...' : `Delete (${selectedYardIds.length})`}
                </button>
              )}
              {canAct && (
                <button
                  onClick={() => setShowAddModal(true)}
                  className="bg-[#e6f0fa] text-[#1a3a6b] hover:bg-[#d0e5f7] px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                >
                  <span className="text-sm font-extrabold">+</span> Add Yard
                </button>
              )}
            </div>
          </div>

          {/* Yard Zones Table */}
          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            {loading ? (
              <div className="p-12 text-center text-gray-500">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
                <p className="text-sm">Loading yard zones...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                      {isSuperAdmin && (
                        <th className="px-4 py-5 w-10">
                          <input
                            type="checkbox"
                            checked={filteredYards.length > 0 && selectedYardIds.length === filteredYards.length}
                            onChange={toggleAllYards}
                            className="w-3.5 h-3.5 rounded border-gray-300 accent-[#1a3a6b] cursor-pointer"
                          />
                        </th>
                      )}
                      <th className="px-8 py-5">Yard ID</th>
                      <th className="px-6 py-5">Yard Name</th>
                      <th className="px-6 py-5">Location</th>
                      <th className="px-6 py-5">Capacity</th>
                      <th className="px-6 py-5">Manager</th>
                      <th className="px-6 py-5">Status</th>
                      <th className="px-6 py-5">Vehicles</th>
                      {isSuperAdmin && <th className="px-6 py-5 text-center">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 text-xs text-gray-600 font-medium">
                    {filteredYards.length === 0 ? (
                      <tr>
                        <td colSpan={isSuperAdmin ? 9 : 7} className="px-8 py-12 text-center text-gray-400 text-sm">
                          No yard zones found. Add your first yard using the button above.
                        </td>
                      </tr>
                    ) : filteredYards.map(y => (
                      <tr
                        key={y.id}
                        className={`hover:bg-[#f0f6ff] transition-colors cursor-pointer ${selectedYardIds.includes(y.id) ? 'bg-blue-50/60' : ''}`}
                        onClick={() => openYardDetail(y)}
                      >
                        {isSuperAdmin && (
                          <td className="px-4 py-5" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedYardIds.includes(y.id)}
                              onChange={() => toggleYardSelect(y.id)}
                              className="w-3.5 h-3.5 rounded border-gray-300 accent-[#1a3a6b] cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="px-8 py-5">
                          <span className="text-[#1a3a6b] font-bold font-mono">YD-{y.id}</span>
                        </td>
                        <td className="px-6 py-5 text-gray-900 font-semibold">{y.name}</td>
                        <td className="px-6 py-5 text-gray-500">{y.location}</td>
                        <td className="px-6 py-5 text-gray-700 font-semibold">{y.capacity}</td>
                        <td className="px-6 py-5 text-gray-800">{y.manager || '—'}</td>
                        <td className="px-6 py-5">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-bold tracking-wider ${
                            y.status === 'Full'
                              ? 'bg-[#ffebe0] text-[#e06c34]'
                              : 'bg-[#e2f9eb] text-[#2c8d5c]'
                          }`}>
                            {y.status || 'Active'}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <button onClick={e => { e.stopPropagation(); openYardDetail(y) }}
                            className="px-3 py-1 bg-[#e6f0fa] text-[#1a3a6b] rounded-lg text-[10px] font-bold hover:bg-[#d0e5f7] transition-colors">
                            View Vehicles
                          </button>
                        </td>
                        {isSuperAdmin && (
                          <td className="px-6 py-5 text-center" onClick={e => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => openEditYard(y)}
                                title="Edit yard"
                                className="w-7 h-7 flex items-center justify-center rounded-md bg-[#e6f0fa] hover:bg-[#1a3a6b] text-[#1a3a6b] hover:text-white transition-colors"
                              >
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H8v-2.414a2 2 0 01.586-1.414z"/>
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDeleteYard(y.id)}
                                disabled={deletingYardId === y.id}
                                title="Delete yard"
                                className="w-7 h-7 flex items-center justify-center rounded-md bg-red-50 hover:bg-red-500 text-red-400 hover:text-white transition-colors disabled:opacity-50"
                              >
                                {deletingYardId === y.id ? (
                                  <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                                ) : (
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                                  </svg>
                                )}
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
            <div className="bg-[#f8f9fa] border-t border-gray-100 px-8 py-4">
              <p className="text-xs text-gray-500 font-semibold">
                Showing {filteredYards.length} of {yards.length} yard{yards.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </>
      ) : (
        /* ── Vehicle Tracking Tab ── */
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
          {vehiclesLoading ? (
            <div className="p-12 text-center text-gray-500">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
              <p className="text-sm">Loading vehicle tracking...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                    <th className="px-6 py-5">Order</th>
                    <th className="px-6 py-5">Customer</th>
                    <th className="px-6 py-5">Vehicle</th>
                    <th className="px-6 py-5">Yard</th>
                    <th className="px-6 py-5">Arrived at Yard</th>
                    <th className="px-6 py-5">Driver Pickup</th>
                    <th className="px-6 py-5">Delivered</th>
                    <th className="px-6 py-5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs text-gray-600 font-medium">
                  {vehicles.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-8 py-12 text-center text-gray-400 text-sm">
                        No vehicles currently in the delivery pipeline.
                      </td>
                    </tr>
                  ) : vehicles.map(v => (
                    <tr key={v.order_id} className="hover:bg-gray-50/50 transition-colors">
                      {/* Order */}
                      <td className="px-6 py-5">
                        <span className="text-[#1a3a6b] font-bold font-mono">#ORD-{v.order_id}</span>
                      </td>
                      {/* Customer */}
                      <td className="px-6 py-5 text-gray-900 font-semibold">{v.customer_name}</td>
                      {/* Vehicle */}
                      <td className="px-6 py-5">
                        <p className="text-gray-800 font-semibold">{v.vehicle_model || '—'}</p>
                        {v.registration_number && (
                          <p className="text-gray-400 text-[10px] mt-0.5 font-mono">{v.registration_number}</p>
                        )}
                      </td>
                      {/* Yard */}
                      <td className="px-6 py-5">
                        <p className="text-gray-800 font-semibold">{v.yard_name || '—'}</p>
                        {v.yard_location && (
                          <p className="text-gray-400 text-[10px] mt-0.5">{v.yard_location}</p>
                        )}
                      </td>
                      {/* Arrived at Yard */}
                      <td className="px-6 py-5">
                        {v.yard_in_time ? (
                          <span className="text-emerald-700 font-semibold">{formatTime(v.yard_in_time)}</span>
                        ) : (
                          <span className="text-gray-400 italic">Not recorded</span>
                        )}
                      </td>
                      {/* Driver Pickup */}
                      <td className="px-6 py-5">
                        {v.driver_pickup_time ? (
                          <span className="text-blue-700 font-semibold">{formatTime(v.driver_pickup_time)}</span>
                        ) : (
                          <span className="text-gray-400 italic">Pending</span>
                        )}
                      </td>
                      {/* Delivered */}
                      <td className="px-6 py-5">
                        {v.delivery_confirmed_at ? (
                          <span className="text-purple-700 font-semibold">{formatTime(v.delivery_confirmed_at)}</span>
                        ) : (
                          <span className="text-gray-400 italic">Pending</span>
                        )}
                      </td>
                      {/* Action */}
                      <td className="px-6 py-5 text-center">
                        {!v.yard_in_time && canAct ? (
                          <button
                            onClick={() => handleMarkArrived(v.order_id)}
                            disabled={arrivingId === v.order_id}
                            className="px-3 py-1.5 bg-[#e6f0fa] text-[#1a3a6b] hover:bg-[#d0e5f7] rounded-lg text-[10px] font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
                          >
                            {arrivingId === v.order_id ? 'Marking...' : 'Mark Arrived'}
                          </button>
                        ) : v.order_status === 'delivered' ? (
                          <span className="px-3 py-1.5 bg-purple-50 text-purple-700 rounded-lg text-[10px] font-bold">
                            Delivered
                          </span>
                        ) : (
                          <span className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-[10px] font-bold">
                            {v.yard_in_time ? 'In Yard' : 'Not Arrived'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="bg-[#f8f9fa] border-t border-gray-100 px-8 py-4">
            <p className="text-xs text-gray-500 font-semibold">
              {vehicles.length} vehicle{vehicles.length !== 1 ? 's' : ''} in tracking
            </p>
          </div>
        </div>
      )}

      {/* Add Yard Modal — centered */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-md overflow-hidden transform transition-all scale-100 duration-300">
            <div className="bg-[#1a3a6b] px-6 py-4.5 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold">Add New Yard Zone</h3>
                <p className="text-[10px] text-blue-200 mt-0.5 font-medium">Add holding, transit, or staging spaces.</p>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-white/80 hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleAddYard} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Yard Name</label>
                <input
                  type="text"
                  placeholder="e.g. Kakkanad Staging"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Location</label>
                <input
                  type="text"
                  placeholder="e.g. Kochi, KL"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] font-medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Capacity</label>
                  <input
                    type="number"
                    placeholder="e.g. 30"
                    value={capacity}
                    onChange={e => setCapacity(e.target.value)}
                    required
                    min="1"
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Status</label>
                  <div className="relative">
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value)}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#1a3a6b] font-medium appearance-none cursor-pointer"
                    >
                      <option value="Active">Active</option>
                      <option value="Full">Full</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
                      <ChevronDown />
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Manager Name</label>
                <input
                  type="text"
                  placeholder="e.g. Sneha Rao"
                  value={manager}
                  onChange={e => setManager(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] font-medium"
                />
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-50 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-lg text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-60"
                >
                  {submitLoading ? 'Saving...' : 'Save Zone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Yard Vehicle Detail Modal (centered) ── */}
      {selectedYard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedYard(null)} />
          <div className="relative bg-white w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col rounded-2xl">

            {/* Panel header */}
            <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2a5298] px-6 py-5 flex items-start justify-between shrink-0">
              <div>
                <p className="text-blue-200 text-[10px] font-bold uppercase tracking-widest mb-1">Yard Details</p>
                <h3 className="text-white text-lg font-extrabold">{selectedYard.name}</h3>
                <p className="text-blue-200 text-xs mt-0.5">{selectedYard.location}</p>
              </div>
              <button onClick={() => setSelectedYard(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors mt-0.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            {/* Yard stats */}
            <div className="grid grid-cols-3 gap-3 px-6 py-4 border-b border-gray-100 shrink-0">
              {[
                { label: 'Capacity',      value: selectedYard.capacity || '—' },
                { label: 'Manager',       value: selectedYard.manager  || '—' },
                { label: 'Status',        value: selectedYard.status   || 'Active' },
              ].map(s => (
                <div key={s.label} className="bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
                  <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-0.5">{s.label}</p>
                  <p className="text-sm font-bold text-gray-800">{s.value}</p>
                </div>
              ))}
            </div>

            {/* Vehicle list */}
            <div className="flex-1 px-6 py-5">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-gray-800">Vehicles in this Yard</h4>
                <div className="flex items-center gap-2">
                  {!yardVehiclesLoading && (
                    <span className="px-3 py-1 bg-[#e6f0fa] text-[#1a3a6b] rounded-full text-xs font-bold">
                      {yardVehicles.length} vehicle{yardVehicles.length !== 1 ? 's' : ''}
                    </span>
                  )}
                  {canAct && (
                    <button onClick={() => { setShowAddVehicle(true); setAddVehicleError('') }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-[11px] font-bold transition-colors">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4"/></svg>
                      Add Vehicle
                    </button>
                  )}
                </div>
              </div>

              {yardVehiclesLoading ? (
                <div className="py-16 text-center">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent" />
                  <p className="text-sm text-gray-400 mt-3">Loading vehicles...</p>
                </div>
              ) : yardVehicles.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-14 h-14 bg-[#e6f0fa] rounded-full flex items-center justify-center mx-auto mb-3 text-2xl">🚗</div>
                  <p className="font-bold text-gray-500">No vehicles in this yard</p>
                  <p className="text-xs text-gray-400 mt-1">Vehicles assigned to this yard will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Summary row: counts by model */}
                  {(() => {
                    const modelCounts = {}
                    yardVehicles.forEach(v => { modelCounts[v.model] = (modelCounts[v.model] || 0) + 1 })
                    return Object.entries(modelCounts).length > 1 ? (
                      <div className="bg-[#e6f0fa] rounded-xl px-4 py-3 mb-4 flex flex-wrap gap-2">
                        {Object.entries(modelCounts).map(([model, count]) => (
                          <span key={model} className="text-[11px] font-bold text-[#1a3a6b]">
                            {model}: <span className="bg-[#1a3a6b] text-white px-1.5 py-0.5 rounded text-[10px]">{count}</span>
                          </span>
                        ))}
                      </div>
                    ) : null
                  })()}

                  {yardVehicles.map(v => (
                    <div key={v.id} className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                      <div className="flex gap-4 p-4">
                        {/* Image */}
                        {v.image_url ? (
                          <img src={v.image_url} alt={v.model}
                            className="w-24 h-16 object-cover rounded-xl border border-gray-100 shrink-0" />
                        ) : (
                          <div className="w-24 h-16 bg-[#e6f0fa] rounded-xl flex items-center justify-center shrink-0">
                            <svg className="w-8 h-8 text-[#1a3a6b]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M3 17h2m14 0h2M5 17a2 2 0 104 0 2 2 0 00-4 0zm10 0a2 2 0 104 0 2 2 0 00-4 0zM5 10l1.5-4.5A2 2 0 018.4 4h7.2a2 2 0 011.9 1.5L19 10H5z"/>
                            </svg>
                          </div>
                        )}

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-extrabold text-gray-900 truncate">{v.model}</p>
                              {v.registration_number && (
                                <p className="text-[10px] font-mono text-gray-400 mt-0.5">{v.registration_number}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                                v.status === 'available' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                v.status === 'booked'    ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                                'bg-gray-100 text-gray-500'
                              }`}>{v.status}</span>
                              {isSuperAdmin && (
                                <>
                                  <button
                                    onClick={() => openEditVehicle(v)}
                                    title="Edit vehicle"
                                    className="w-6 h-6 flex items-center justify-center rounded-md bg-[#e6f0fa] hover:bg-[#1a3a6b] text-[#1a3a6b] hover:text-white transition-colors">
                                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 112.828 2.828L11.828 15.828a2 2 0 01-1.414.586H8v-2.414a2 2 0 01.586-1.414z"/>
                                    </svg>
                                  </button>
                                  <button
                                    onClick={() => handleDeleteVehicle(v.id)}
                                    disabled={deletingId === v.id}
                                    title="Delete vehicle"
                                    className="w-6 h-6 flex items-center justify-center rounded-md bg-red-50 hover:bg-red-500 text-red-400 hover:text-white transition-colors disabled:opacity-50">
                                    {deletingId === v.id ? (
                                      <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                                    ) : (
                                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                                      </svg>
                                    )}
                                  </button>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Tags: Variant, Color, Fuel, Year */}
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {v.variant && (
                              <span className="px-2 py-0.5 bg-purple-50 border border-purple-100 text-purple-700 text-[10px] font-bold rounded">
                                {v.variant}
                              </span>
                            )}
                            {v.color && (
                              <span className="px-2 py-0.5 bg-orange-50 border border-orange-100 text-orange-700 text-[10px] font-bold rounded flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full border border-orange-200" style={{ background: v.color.toLowerCase() }} />
                                {v.color}
                              </span>
                            )}
                            {v.fuel_type && (
                              <span className="px-2 py-0.5 bg-gray-50 border border-gray-200 text-gray-600 text-[10px] font-bold rounded">
                                {v.fuel_type}
                              </span>
                            )}
                            {v.year && (
                              <span className="px-2 py-0.5 bg-gray-50 border border-gray-200 text-gray-600 text-[10px] font-bold rounded">
                                {v.year}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Add Vehicle to Yard Modal (stock entry) ── */}
      {showAddVehicle && selectedYard && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => { setShowAddVehicle(false); resetStockForm() }} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2a5298] px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-base">Add Vehicles to Yard</h3>
                <p className="text-blue-200 text-[11px] mt-0.5">{selectedYard.name} — New stock entry</p>
              </div>
              <button onClick={() => { setShowAddVehicle(false); resetStockForm() }}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <form onSubmit={handleAddStock} className="px-6 py-5 space-y-4">
              {addVehicleError && (
                <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm font-medium">{addVehicleError}</div>
              )}

              {/* Vehicle Model Name */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Vehicle Model Name</label>
                <input
                  type="text"
                  value={stockModel}
                  onChange={e => setStockModel(e.target.value)}
                  placeholder="e.g. Tata Nexon EV Max"
                  required
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-medium"
                />
              </div>

              {/* Number of Vehicles */}
              {(() => {
                const remaining = (selectedYard?.capacity || 0) - yardVehicles.length
                const isFull = remaining <= 0
                return (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Number of Vehicles</label>
                    <input
                      type="number"
                      value={stockQty}
                      onChange={e => handleQtyChange(e.target.value)}
                      min={1}
                      max={Math.max(1, remaining)}
                      disabled={isFull}
                      required
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-medium disabled:opacity-50"
                    />
                    {isFull ? (
                      <p className="text-[10px] text-red-500 font-semibold mt-1">Yard is at full capacity ({selectedYard?.capacity} / {selectedYard?.capacity}). No more vehicles can be added.</p>
                    ) : (
                      <p className="text-[10px] text-gray-400 mt-1">Max <span className="font-bold text-gray-600">{remaining}</span> more vehicle{remaining !== 1 ? 's' : ''} — yard capacity {yardVehicles.length} / {selectedYard?.capacity}.</p>
                    )}
                  </div>
                )
              })()}

              {/* Temporary Numbers — one per unit */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
                  Temporary Numbers <span className="text-gray-400 font-normal normal-case">({stockQty} unit{stockQty !== 1 ? 's' : ''})</span>
                </label>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {stockTempNums.map((num, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-gray-400 w-6 text-right shrink-0">{i + 1}.</span>
                      <input
                        type="text"
                        value={num}
                        onChange={e => handleTempNumChange(i, e.target.value)}
                        placeholder={`e.g. KL-01-TMP-${String(i + 1).padStart(3, '0')}`}
                        className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-mono"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-gray-400 mt-1.5">Temporary numbers will be used as registration numbers in inventory until permanent plates are issued.</p>
              </div>

              {/* Vehicle Image */}
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">
                  Vehicle Image <span className="text-gray-400 font-normal normal-case">(optional)</span>
                </label>
                {stockImagePreview ? (
                  <div className="relative w-full h-40 rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                    <img src={stockImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => { setStockImage(null); setStockImagePreview(null) }}
                      className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-full bg-black/50 hover:bg-black/70 text-white transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer bg-gray-50 hover:bg-[#f0f6ff] hover:border-[#1a3a6b] transition-colors group">
                    <svg className="w-8 h-8 text-gray-300 group-hover:text-[#1a3a6b] mb-2 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5V19a1.5 1.5 0 001.5 1.5h15A1.5 1.5 0 0021 19v-2.5M16 9l-4-4-4 4M12 5v11" />
                    </svg>
                    <span className="text-xs text-gray-400 group-hover:text-[#1a3a6b] font-semibold transition-colors">Click to upload image</span>
                    <span className="text-[10px] text-gray-300 mt-0.5">JPG, PNG, WebP — max 8MB</span>
                    <input type="file" accept="image/*" className="hidden" onChange={handleStockImageChange} />
                  </label>
                )}
              </div>

              <div className="flex gap-3 pt-1 border-t border-gray-100">
                <button type="button" onClick={() => { setShowAddVehicle(false); resetStockForm() }}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit"
                  disabled={addingVehicle || !stockModel.trim() || ((selectedYard?.capacity || 0) - yardVehicles.length) <= 0}
                  className="flex-1 py-2.5 rounded-xl bg-[#1a3a6b] hover:bg-[#152e55] text-white text-sm font-bold transition-colors disabled:opacity-60">
                  {addingVehicle ? 'Adding...' : `Add ${stockQty} Vehicle${stockQty !== 1 ? 's' : ''}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Yard Zone Modal (Super Admin only) ── */}
      {editYard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-[#1a3a6b] px-6 py-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-base font-bold">Edit Yard Zone</h3>
                <p className="text-[10px] text-blue-200 mt-0.5 font-medium">Update yard zone details</p>
              </div>
              <button onClick={() => setEditYard(null)} className="text-white/80 hover:text-white transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleEditYardSave} className="p-6 space-y-4">
              {editYardError && (
                <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm font-medium">{editYardError}</div>
              )}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Yard Name</label>
                <input
                  type="text"
                  value={editYardForm.name}
                  onChange={e => setEditYardForm(f => ({ ...f, name: e.target.value }))}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#1a3a6b] font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Location</label>
                <input
                  type="text"
                  value={editYardForm.location}
                  onChange={e => setEditYardForm(f => ({ ...f, location: e.target.value }))}
                  required
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#1a3a6b] font-medium"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Capacity</label>
                  <input
                    type="number"
                    value={editYardForm.capacity}
                    onChange={e => setEditYardForm(f => ({ ...f, capacity: e.target.value }))}
                    required
                    min="1"
                    className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#1a3a6b] font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Status</label>
                  <div className="relative">
                    <select
                      value={editYardForm.status}
                      onChange={e => setEditYardForm(f => ({ ...f, status: e.target.value }))}
                      className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-[#1a3a6b] font-medium appearance-none cursor-pointer"
                    >
                      <option value="Active">Active</option>
                      <option value="Full">Full</option>
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
                      <ChevronDown />
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Manager Name</label>
                <input
                  type="text"
                  value={editYardForm.manager}
                  onChange={e => setEditYardForm(f => ({ ...f, manager: e.target.value }))}
                  placeholder="e.g. Sneha Rao"
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 text-sm text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] font-medium"
                />
              </div>
              <div className="flex justify-end gap-3 border-t border-gray-50 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setEditYard(null)}
                  className="px-4 py-2.5 border border-gray-200 hover:bg-gray-50 text-gray-500 rounded-lg text-xs font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editYardLoading}
                  className="px-5 py-2.5 bg-[#1a3a6b] hover:bg-[#152e55] text-white rounded-lg text-xs font-bold transition-colors shadow-sm disabled:opacity-60"
                >
                  {editYardLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Vehicle Modal (Super Admin only) ── */}
      {editVehicle && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setEditVehicle(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-[#1a3a6b] to-[#2a5298] px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-white font-bold text-base">Edit Vehicle</h3>
                <p className="text-blue-200 text-[11px] mt-0.5">Update vehicle details in yard inventory</p>
              </div>
              <button onClick={() => setEditVehicle(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            <form onSubmit={handleEditSave} className="px-6 py-5 space-y-4">
              {editError && (
                <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl px-4 py-3 text-sm font-medium">{editError}</div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Model Name</label>
                <input
                  type="text"
                  value={editForm.model}
                  onChange={e => setEditForm(f => ({ ...f, model: e.target.value }))}
                  required
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Registration Number</label>
                <input
                  type="text"
                  value={editForm.registration_number}
                  onChange={e => setEditForm(f => ({ ...f, registration_number: e.target.value.toUpperCase() }))}
                  placeholder="e.g. KL-01-AB-1234"
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Status</label>
                  <select
                    value={editForm.status}
                    onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:border-[#1a3a6b] appearance-none">
                    <option value="available">Available</option>
                    <option value="booked">Booked</option>
                    <option value="delivered">Delivered</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Year</label>
                  <input
                    type="number"
                    value={editForm.year}
                    onChange={e => setEditForm(f => ({ ...f, year: e.target.value }))}
                    placeholder="e.g. 2024"
                    min="2000" max="2030"
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Color</label>
                  <input
                    type="text"
                    value={editForm.color}
                    onChange={e => setEditForm(f => ({ ...f, color: e.target.value }))}
                    placeholder="e.g. Cosmic Blue"
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] focus:bg-white transition-colors font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Fuel Type</label>
                  <select
                    value={editForm.fuel_type}
                    onChange={e => setEditForm(f => ({ ...f, fuel_type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm text-gray-800 bg-gray-50 focus:outline-none focus:border-[#1a3a6b] appearance-none">
                    <option value="">— Select —</option>
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Electric">Electric</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="CNG">CNG</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-1 border-t border-gray-100">
                <button type="button" onClick={() => setEditVehicle(null)}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button type="submit" disabled={editLoading}
                  className="flex-1 py-2.5 rounded-xl bg-[#1a3a6b] hover:bg-[#152e55] text-white text-sm font-bold transition-colors disabled:opacity-60">
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
