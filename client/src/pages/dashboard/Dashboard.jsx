import { useEffect, useState } from 'react'
import axios from 'axios'
import KPICards from '../../components/dashboard/KPICards'
import RecentOrders from '../../components/dashboard/RecentOrders'
import InventoryStatus from '../../components/dashboard/InventoryStatus'
import DocVerification from '../../components/dashboard/DocVerification'

const DAY_OPTIONS = [
  { label: 'Last 7 Days',  value: 7 },
  { label: 'Last 30 Days', value: 30 },
  { label: 'Last 90 Days', value: 90 },
  { label: 'All Time',     value: 3650 },
]

export default function Dashboard() {
  const [stats,     setStats]     = useState(null)
  const [orders,    setOrders]    = useState([])
  const [inventory, setInventory] = useState([])
  const [loading,   setLoading]   = useState(true)
  const [days,      setDays]      = useState(30)
  const [showDrop,  setShowDrop]  = useState(false)

  useEffect(() => { load(days) }, [days])

  function load(d) {
    setLoading(true)
    Promise.all([
      axios.get(`/api/dashboard/stats?days=${d}`).then(r => setStats(r.data)).catch(() => setStats({ totalVehicles: 0, activeOrders: 0, pendingDeliveries: 0, dailyRevenue: 0, newOrders: 0 })),
      axios.get(`/api/dashboard/orders?days=${d}`).then(r => setOrders(r.data)).catch(() => setOrders([])),
      axios.get('/api/dashboard/inventory').then(r => setInventory(r.data)).catch(() => setInventory([]))
    ]).finally(() => setLoading(false))
  }

  const selectedLabel = DAY_OPTIONS.find(o => o.value === days)?.label || 'Last 30 Days'

  return (
    <div className="space-y-6">

      {/* Heading row */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Dashboard Overview</h2>
          <p className="text-sm text-gray-400 mt-1">Real-time enterprise metrics across all dealership operations.</p>
        </div>
        <div className="flex items-center gap-3">

          {/* Days filter dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowDrop(p => !p)}
              className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 font-semibold border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition-colors shadow-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {selectedLabel}
              <svg xmlns="http://www.w3.org/2000/svg" className={`w-3.5 h-3.5 text-gray-400 transition-transform ${showDrop ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showDrop && (
              <div className="absolute right-0 mt-2 w-44 bg-white rounded-xl border border-gray-100 shadow-lg z-20 overflow-hidden">
                {DAY_OPTIONS.map(opt => (
                  <button key={opt.value}
                    onClick={() => { setDays(opt.value); setShowDrop(false) }}
                    className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${days === opt.value ? 'bg-[#e6f0fa] text-[#1a3a6b] font-bold' : 'text-gray-600 hover:bg-gray-50'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded-lg bg-white hover:bg-gray-50 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export PDF
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 bg-white border border-gray-100 rounded-xl shadow-sm">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
          <p className="text-sm">Loading {selectedLabel.toLowerCase()} metrics...</p>
        </div>
      ) : (
        <>
          {/* New orders banner for selected window */}
          {stats?.newOrders !== undefined && (
            <div className="bg-[#1a3a6b] rounded-xl px-5 py-3.5 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <p className="text-white text-sm font-semibold">
                  <span className="font-extrabold text-lg">{stats.newOrders}</span> new orders in the {selectedLabel.toLowerCase()}
                </p>
              </div>
              <p className="text-blue-200 text-xs font-medium">
                Total Revenue: ₹{parseFloat(stats.dailyRevenue || 0).toLocaleString('en-IN')}
              </p>
            </div>
          )}

          {/* KPI Cards */}
          <KPICards stats={stats} />

          {/* Main content grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2">
              <RecentOrders orders={orders} />
            </div>
            <div>
              <InventoryStatus inventory={inventory} />
            </div>
          </div>

          {/* Document Verification */}
          <DocVerification />
        </>
      )}

    </div>
  )
}
