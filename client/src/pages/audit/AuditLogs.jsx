import { useEffect, useState, useCallback } from 'react'
import axios from 'axios'

const ENTITY_COLORS = {
  order:   'bg-blue-50 text-blue-700',
  vehicle: 'bg-indigo-50 text-indigo-700',
  user:    'bg-violet-50 text-violet-700',
  pdi:     'bg-amber-50 text-amber-700',
  payment: 'bg-emerald-50 text-emerald-700',
}
const entityColor = t => ENTITY_COLORS[t?.toLowerCase()] || 'bg-gray-100 text-gray-600'

function fmt(ts) {
  if (!ts) return '—'
  return new Date(ts).toLocaleString('en-IN', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })
}

const PAGE_SIZE = 25

export default function AuditLogs() {
  const [logs, setLogs]       = useState([])
  const [total, setTotal]     = useState(0)
  const [loading, setLoading] = useState(true)
  const [page, setPage]       = useState(1)
  const [search, setSearch]   = useState('')
  const [entity, setEntity]   = useState('')
  const [from, setFrom]       = useState('')
  const [to, setTo]           = useState('')
  const [expanded, setExpanded] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = { page, limit: PAGE_SIZE }
    if (search) params.action = search
    if (entity) params.entity_type = entity
    if (from)   params.from = from
    if (to)     params.to = to
    axios.get('/api/audit-logs', { params })
      .then(r => { setLogs(r.data.logs || []); setTotal(r.data.total || 0) })
      .catch(() => { setLogs([]); setTotal(0) })
      .finally(() => setLoading(false))
  }, [page, search, entity, from, to])

  useEffect(() => { load() }, [load])

  function reset() { setSearch(''); setEntity(''); setFrom(''); setTo(''); setPage(1) }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-[28px] font-bold text-[#1a3a6b]">Audit Logs</h2>
        <p className="text-sm text-gray-500 font-medium mt-0.5">Complete activity history — who changed what and when.</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[180px]">
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" />
          </svg>
          <input type="text" placeholder="Search action..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg pl-10 pr-4 py-2.5 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
        </div>
        <div className="relative">
          <select value={entity} onChange={e => { setEntity(e.target.value); setPage(1) }}
            className="bg-white border border-gray-200 rounded-lg px-4 py-2.5 text-xs font-semibold text-gray-700 focus:outline-none focus:border-[#1a3a6b] appearance-none pr-8 cursor-pointer">
            <option value="">All Entities</option>
            {['order','vehicle','user','pdi','payment','yard','test_drive'].map(e => (
              <option key={e} value={e}>{e.charAt(0).toUpperCase()+e.slice(1).replace('_',' ')}</option>
            ))}
          </select>
          <svg className="w-3 h-3 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none fill-current" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
        </div>
        <input type="date" value={from} onChange={e => { setFrom(e.target.value); setPage(1) }}
          className="border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:border-[#1a3a6b]" />
        <input type="date" value={to} onChange={e => { setTo(e.target.value); setPage(1) }}
          className="border border-gray-200 rounded-lg px-3 py-2.5 text-xs font-semibold text-gray-700 bg-white focus:outline-none focus:border-[#1a3a6b]" />
        {(search || entity || from || to) && (
          <button onClick={reset} className="px-3 py-2.5 text-xs font-semibold text-gray-500 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-50 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-800">Activity Log</h3>
          <span className="text-xs font-semibold text-gray-400">{total} entries</span>
        </div>
        {loading ? (
          <div className="p-12 text-center"><div className="animate-spin rounded-full h-7 w-7 border-4 border-blue-500 border-t-transparent mx-auto" /></div>
        ) : logs.length === 0 ? (
          <div className="p-14 text-center">
            <p className="text-sm font-semibold text-gray-500">No logs found</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting the filters.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100">
                    <th className="px-5 py-3.5">Timestamp</th>
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Action</th>
                    <th className="px-5 py-3.5">Entity</th>
                    <th className="px-5 py-3.5">Remarks</th>
                    <th className="px-5 py-3.5">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm text-gray-600">
                  {logs.map(log => (
                    <>
                      <tr key={log.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-5 py-3.5 text-xs text-gray-400 whitespace-nowrap">{fmt(log.created_at)}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-[#e6f0fa] flex items-center justify-center text-[9px] font-bold text-[#1a3a6b]">
                              {(log.user_name || 'S')[0].toUpperCase()}
                            </div>
                            <span className="text-xs font-semibold text-gray-700">{log.user_name || 'System'}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                            {log.user_role || '—'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-semibold text-gray-800">{log.action}</td>
                        <td className="px-5 py-3.5">
                          {log.entity_type && (
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${entityColor(log.entity_type)}`}>
                              {log.entity_type}{log.entity_id ? ` #${log.entity_id}` : ''}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-gray-500 max-w-[160px] truncate">{log.remarks || '—'}</td>
                        <td className="px-5 py-3.5">
                          {(log.old_value || log.new_value) && (
                            <button onClick={() => setExpanded(expanded === log.id ? null : log.id)}
                              className="px-2.5 py-1 text-[10px] font-bold text-[#1a3a6b] bg-[#e6f0fa] rounded-full hover:bg-[#d0e4f7] transition-colors">
                              {expanded === log.id ? 'Hide' : 'View'}
                            </button>
                          )}
                        </td>
                      </tr>
                      {expanded === log.id && (
                        <tr key={`${log.id}-detail`} className="bg-gray-50">
                          <td colSpan={7} className="px-5 py-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Previous Value</p>
                                <pre className="text-[11px] text-gray-600 bg-white border border-gray-100 rounded-lg p-3 overflow-auto max-h-40 whitespace-pre-wrap">
                                  {log.old_value ? JSON.stringify(typeof log.old_value === 'string' ? JSON.parse(log.old_value) : log.old_value, null, 2) : 'null'}
                                </pre>
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Updated Value</p>
                                <pre className="text-[11px] text-gray-600 bg-white border border-gray-100 rounded-lg p-3 overflow-auto max-h-40 whitespace-pre-wrap">
                                  {log.new_value ? JSON.stringify(typeof log.new_value === 'string' ? JSON.parse(log.new_value) : log.new_value, null, 2) : 'null'}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 py-4 border-t border-gray-50 flex items-center justify-between">
              <p className="text-xs text-gray-400 font-medium">
                Showing {(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE, total)} of {total}
              </p>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-[#1a3a6b] disabled:opacity-30 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
                </button>
                {Array.from({length: Math.min(totalPages,5)},(_,i)=>i+1).map(p => (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${page===p ? 'bg-[#1a3a6b] text-white' : 'border border-gray-200 text-gray-500 hover:border-[#1a3a6b]'}`}>
                    {p}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages}
                  className="w-7 h-7 flex items-center justify-center rounded-lg border border-gray-200 text-gray-400 hover:border-[#1a3a6b] disabled:opacity-30 transition-colors">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
