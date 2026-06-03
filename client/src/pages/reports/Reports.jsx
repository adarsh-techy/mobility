import { useEffect, useState } from 'react'
import axios from 'axios'

export default function Reports() {
  const [metrics, setMetrics] = useState([])
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/api/reports')
      .then(res => {
        setMetrics(res.data.metrics || [])
        setSales(res.data.sales || [])
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Performance Analytics & Reports</h2>
        <p className="text-sm text-gray-400 mt-1">Review operational metrics, sales conversions, and fleet logs.</p>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 bg-white border border-gray-100 rounded-xl shadow-sm">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent mb-3" />
          <p className="text-sm">Loading performance metrics...</p>
        </div>
      ) : (
        <>
          {/* Grid of cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {metrics.map(r => (
              <div key={r.metric} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{r.metric}</p>
                <div className="flex justify-between items-baseline mt-2">
                  <p className="text-2xl font-extrabold text-gray-900">{r.value}</p>
                  <span className={`text-xs font-bold ${
                    r.trend === 'up' ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {r.change}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Visual Analytics Sections */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Monthly Sales Distribution</h3>
              
              <div className="space-y-4">
                {sales.length === 0 ? (
                  <p className="text-sm text-gray-400">No sales transactions available to compile distribution chart.</p>
                ) : (
                  sales.map((s, idx) => {
                    const colors = ['bg-blue-600', 'bg-indigo-600', 'bg-violet-600', 'bg-cyan-600', 'bg-sky-600']
                    const color = colors[idx % colors.length]
                    // Calculate a simulated percentage for progress bar
                    const percent = s.count > 0 ? (s.count * 10) + 30 : 0
                    return (
                      <div key={s.model}>
                        <div className="flex justify-between text-sm font-semibold text-gray-700 mb-1">
                          <span>{s.model}</span>
                          <span>{s.count} Reserv. ({percent}%)</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div className={`${color} h-full rounded-full`} style={{ width: `${percent}%` }} />
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Quarterly Target Met</h3>
                <div className="relative w-40 h-40 mx-auto flex items-center justify-center rounded-full border-8 border-gray-100">
                  {/* Inner ring */}
                  <div className="absolute inset-0 rounded-full border-8 border-blue-600 border-t-transparent border-r-transparent transform -rotate-45" />
                  <div className="text-center">
                    <p className="text-3xl font-extrabold text-gray-900">82%</p>
                    <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-widest mt-0.5">Target</p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-400 text-center mt-6">
                Dealership is currently outperforming projections by +6.2% over Q3.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
