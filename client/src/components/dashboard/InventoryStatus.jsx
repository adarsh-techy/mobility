import { PieChart, Pie, Cell } from 'recharts'

const COLORS = { available: '#bfdbfe', booked: '#1e3a8a' }

export default function InventoryStatus({ inventory }) {
  const available = inventory.find(i => i.status === 'available')
  const booked    = inventory.find(i => i.status === 'booked')
  const avCount   = parseInt(available?.count ?? 0)
  const bkCount   = parseInt(booked?.count ?? 0)

  const data = [
    { name: 'Available', value: avCount, color: COLORS.available },
    { name: 'Booked',    value: bkCount, color: COLORS.booked },
  ]

  return (
    <div className="bg-white rounded-xl p-6">
      <h3 className="font-semibold text-gray-800 mb-4">Vehicle Inventory Status</h3>

      <div className="flex flex-col items-center">
        <div className="relative">
          <PieChart width={200} height={200}>
            <Pie
              data={data}
              cx={100}
              cy={100}
              innerRadius={58}
              outerRadius={90}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
              strokeWidth={0}
            >
              {data.map((entry, i) => (
                <Cell key={i} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-2xl font-bold text-gray-800">{avCount}</span>
            <span className="text-xs text-gray-400 mt-0.5">Available</span>
          </div>
        </div>

        <div className="flex items-center gap-6 mt-2">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-200 inline-block" />
            <span className="text-xs text-gray-500">Available ({avCount})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: COLORS.booked }} />
            <span className="text-xs text-gray-500">Booked ({bkCount})</span>
          </div>
        </div>
      </div>
    </div>
  )
}
