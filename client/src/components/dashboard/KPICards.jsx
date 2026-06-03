const CarIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 17h8M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
  </svg>
)
const BookingIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
  </svg>
)
const TruckIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
  </svg>
)
const RevenueIcon = () => (
  <span className="text-lg font-semibold text-gray-500">₹</span>
)

const cards = [
  { key: 'totalVehicles',     label: 'Total Vehicles',      Icon: CarIcon },
  { key: 'activeOrders',      label: 'Active Bookings',     Icon: BookingIcon },
  { key: 'pendingDeliveries', label: 'Pending Deliveries',  Icon: TruckIcon },
  { key: 'dailyRevenue',      label: "Today's Revenue",     Icon: RevenueIcon, currency: true },
]

function formatRevenue(val) {
  const n = parseFloat(val) || 0
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`
  if (n >= 1000)   return `₹${(n / 1000).toFixed(1)}K`
  return `₹${n}`
}

export default function KPICards({ stats }) {
  const userStr = localStorage.getItem('user')
  let user = null
  try {
    user = userStr ? JSON.parse(userStr) : null
  } catch (e) {}

  const filteredCards = cards.filter(c => {
    if (c.key === 'dailyRevenue') {
      return user?.role !== 'Staff'
    }
    return true
  })

  const gridClass = filteredCards.length === 3 ? 'grid grid-cols-1 md:grid-cols-3 gap-4' : 'grid grid-cols-2 lg:grid-cols-4 gap-4'

  return (
    <div className={gridClass}>
      {filteredCards.map(c => (
        <div key={c.key} className="bg-blue-50 rounded-xl p-5 shadow-sm hover:shadow transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-gray-500 font-medium">{c.label}</p>
            <c.Icon />
          </div>
          <p className="text-3xl font-bold text-gray-800">
            {!stats
              ? '—'
              : c.currency
                ? formatRevenue(stats[c.key])
                : stats[c.key] ?? 0}
          </p>
        </div>
      ))}
    </div>
  )
}
