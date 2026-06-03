const STATUS_STYLE = {
  verified: 'text-green-600',
  ready:    'text-green-600',
  pdi:      'text-orange-500',
  active:   'text-green-600',
  pending:  'text-orange-500',
  completed:'text-green-600',
  cancelled:'text-red-500',
}

function statusLabel(s) {
  const map = { active: 'Verified', pending: 'PDI', completed: 'Ready' }
  return map[s] || (s.charAt(0).toUpperCase() + s.slice(1))
}

function fmtId(id) {
  return `BK-${String(id).padStart(3, '0')}`
}

export default function RecentOrders({ orders }) {
  return (
    <div className="bg-white rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4">
        <h3 className="font-semibold text-gray-800">Recent Bookings</h3>
        <button className="text-sm text-blue-600 hover:underline font-medium">View All</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-t border-b border-gray-100">
              {['Booking ID', 'Customer Name', 'Car Model', 'Status', 'Booking Date'].map(h => (
                <th key={h} className="px-6 py-3 text-left text-xs text-gray-400 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orders.map((o, i) => (
              <tr key={o.id} className={`hover:bg-gray-50 ${i < orders.length - 1 ? 'border-b border-gray-50' : ''}`}>
                <td className="px-6 py-3.5 font-semibold text-gray-800">{fmtId(o.id)}</td>
                <td className="px-6 py-3.5 text-gray-700">{o.customer_name}</td>
                <td className="px-6 py-3.5 text-gray-600">{o.vehicle_model}</td>
                <td className="px-6 py-3.5">
                  <span className={`font-medium ${STATUS_STYLE[o.status] || STATUS_STYLE[statusLabel(o.status).toLowerCase()] || 'text-gray-600'}`}>
                    {statusLabel(o.status)}
                  </span>
                </td>
                <td className="px-6 py-3.5 text-gray-500">{String(o.booking_date).slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
