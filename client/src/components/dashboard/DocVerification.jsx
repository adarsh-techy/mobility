import { useEffect, useState } from 'react'
import axios from 'axios'

const STATUS_STYLE = {
  pending:  { badge: 'bg-amber-50 text-amber-700',  row: 'border-amber-100' },
  verified: { badge: 'bg-emerald-50 text-emerald-700', row: 'border-emerald-100' },
  failed:   { badge: 'bg-rose-50 text-rose-700',    row: 'border-rose-100' },
}

export default function DocVerification() {
  const [docs, setDocs]         = useState([])
  const [loading, setLoading]   = useState(true)
  const [updating, setUpdating] = useState(null)
  const [filter, setFilter]     = useState('pending')

  useEffect(() => { load() }, [filter])

  function load() {
    setLoading(true)
    axios.get(`/api/documents?status=${filter}`)
      .then(r => setDocs(r.data))
      .catch(() => setDocs([]))
      .finally(() => setLoading(false))
  }

  async function updateStatus(id, status) {
    setUpdating(id)
    try {
      const res = await axios.patch(`/api/documents/${id}/status`, { status })
      setDocs(p => filter === 'pending'
        ? p.filter(d => d.id !== id)
        : p.map(d => d.id === id ? { ...d, status: res.data.status } : d)
      )
    } catch (err) { alert(err.response?.data?.error || 'Update failed') }
    finally { setUpdating(null) }
  }

  const pendingCount = filter === 'pending' ? docs.length : null

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Document Verification</h3>
            {pendingCount > 0 && (
              <p className="text-xs text-amber-600 font-semibold">{pendingCount} pending review</p>
            )}
          </div>
        </div>
        {/* Filter tabs */}
        <div className="flex bg-gray-100 rounded-lg p-0.5 gap-0.5">
          {['pending','verified','failed'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-[10px] font-bold capitalize transition-all ${
                filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'
              }`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="divide-y divide-gray-50">
        {loading ? (
          <div className="flex justify-center items-center py-10">
            <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: '#1a3a6b', borderTopColor: 'transparent' }}/>
          </div>
        ) : docs.length === 0 ? (
          <div className="text-center py-10">
            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <p className="text-xs font-semibold text-gray-400">No {filter} documents</p>
          </div>
        ) : (
          docs.map(doc => {
            const s = STATUS_STYLE[doc.status] || STATUS_STYLE.pending
            return (
              <div key={doc.id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50/60 transition-colors">
                {/* Icon */}
                <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
                  </svg>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-gray-800 capitalize truncate">
                    {doc.type?.replace(/_/g, ' ')}
                  </p>
                  <p className="text-[10px] text-gray-400 truncate">
                    {doc.customer_name || doc.user_name || 'Customer'}
                    {doc.order_id ? ` · #ORD-${String(doc.order_id).padStart(4,'0')}` : ''}
                  </p>
                </div>

                {/* Status badge */}
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize shrink-0 ${s.badge}`}>
                  {doc.status}
                </span>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {doc.file_url && (
                    <a href={doc.file_url} target="_blank" rel="noreferrer"
                      className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors" title="View file">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                      </svg>
                    </a>
                  )}
                  {doc.status !== 'verified' && (
                    <button onClick={() => updateStatus(doc.id, 'verified')}
                      disabled={updating === doc.id}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors">
                      {updating === doc.id ? '...' : 'Verify'}
                    </button>
                  )}
                  {doc.status !== 'failed' && (
                    <button onClick={() => updateStatus(doc.id, 'failed')}
                      disabled={updating === doc.id}
                      className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-[10px] font-bold hover:bg-rose-600 disabled:opacity-50 transition-colors">
                      Reject
                    </button>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
