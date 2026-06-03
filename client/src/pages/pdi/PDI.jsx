import { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'

function getVehicleImage(model, imageUrl) {
  if (imageUrl) return imageUrl
  if (!model) return '/punch_ev_blue.png'
  const m = model.toLowerCase()
  if (m.includes('harrier')) return '/harrier_red.png'
  if (m.includes('nexon ev') || m.includes('nexon e')) return '/nexon_ev_blue.png'
  if (m.includes('nexon')) return '/nexon_white.png'
  return '/punch_ev_blue.png'
}

const statusStyle = {
  Completed:    'bg-emerald-50 text-emerald-700 border border-emerald-100',
  'In Progress':'bg-blue-50 text-blue-700 border border-blue-100',
  Pending:      'bg-orange-50 text-orange-600 border border-orange-100',
  Failed:       'bg-rose-50 text-rose-700 border border-rose-100',
}

function displayStatus(s) {
  if (s === 'Passed') return 'Completed'
  if (s === 'Inspecting') return 'In Progress'
  return s || 'Pending'
}

function StatusBadge({ s }) {
  const ds = displayStatus(s)
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${statusStyle[ds] || 'bg-gray-100 text-gray-500'}`}>
      {ds === 'Completed' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
      {ds === 'In Progress' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />}
      {ds === 'Pending' && <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />}
      {ds === 'Failed' && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
      {ds}
    </span>
  )
}

function fmt(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

// ── PDI Checklist categories (real car showroom PDI) ─────────────────────────
const PDI_CATEGORIES = [
  {
    id: 'exterior', label: 'Exterior Inspection', icon: '🚗',
    items: [
      'Body paint condition (no scratches/dents)',
      'All panels properly aligned',
      'Windshield & glass (no chips/cracks)',
      'All lights functional (headlights, tail, fog)',
      'Wiper blades condition',
      'Tyres – tread depth & pressure (all 5)',
      'Alloy wheels / rim condition',
      'Door locks & handles functional',
      'Boot / bonnet opens & closes properly',
      'Fuel cap intact & locking',
    ]
  },
  {
    id: 'interior', label: 'Interior Inspection', icon: '🪑',
    items: [
      'Dashboard & instrument cluster functional',
      'Seat upholstery (no tears/stains)',
      'Seatbelts & buckles functional',
      'AC / Heater working properly',
      'Infotainment system & speakers',
      'Sunroof / moonroof operation (if applicable)',
      'Power windows all functional',
      'Interior trim & carpet clean',
      'Rear-view & side mirrors adjusted',
      'All switches & controls operational',
    ]
  },
  {
    id: 'mechanical', label: 'Mechanical & Engine', icon: '⚙️',
    items: [
      'Engine start & idle (no unusual noise)',
      'Engine oil level & condition',
      'Coolant level checked',
      'Brake fluid level',
      'Power steering fluid (if applicable)',
      'Transmission (smooth gear shifts)',
      'Clutch operation (MT) / paddle shift (AT)',
      'Suspension – no noise on bumps',
      'Brakes (front & rear – no pulling)',
      'Exhaust – no excessive smoke/noise',
    ]
  },
  {
    id: 'electrical', label: 'Electrical Systems', icon: '⚡',
    items: [
      'Battery voltage & terminals clean',
      'Alternator charging confirmed',
      'OBD-II scan – no fault codes',
      'Central locking & remote key',
      'Horn functional',
      'Reverse camera / sensors active',
      'TPMS (tyre pressure monitoring)',
      'EV battery SoC & range displayed (EV only)',
    ]
  },
  {
    id: 'safety', label: 'Safety & Compliance', icon: '🛡️',
    items: [
      'Spare tyre / tyre inflator kit present',
      'Jack & tool kit in boot',
      'First aid kit present',
      'Warning triangle / reflective vest',
      'All documents in order (RC, insurance etc.)',
      'Vehicle matched to booking (colour, variant)',
      'Odometer reading recorded',
    ]
  },
]

const ACCESSORIES_LIST = [
  { id: 'mudflaps',      label: 'Mud Flaps (set of 4)' },
  { id: 'seatcovers',   label: 'Seat Covers (PU / fabric)' },
  { id: 'floormat',     label: 'Floor Mats (3D / 5D)' },
  { id: 'dashcam',      label: 'Dash Camera' },
  { id: 'reversepark',  label: 'Reverse Parking Sensors' },
  { id: 'camguard',     label: 'Reverse Camera Guard' },
  { id: 'bodycover',    label: 'Car Body Cover' },
  { id: 'suncurtain',   label: 'Sun Curtains / Shades' },
  { id: 'perfume',      label: 'Car Perfume / Air Freshener' },
  { id: 'tyreair',      label: 'Tyre Inflator / Portable Pump' },
  { id: 'armrest',      label: 'Armrest Console' },
  { id: 'cargotray',    label: 'Boot Cargo Tray / Liner' },
  { id: 'navupdate',    label: 'Navigation Map Update' },
  { id: 'antirustcoat', label: 'Anti-Rust Underbody Coating' },
  { id: '3mfilm',       label: 'Paint Protection Film (PPF)' },
  { id: 'seatshield',   label: 'Seat Cushion / Lumbar Support' },
]

function initChecklist() {
  const c = {}
  PDI_CATEGORIES.forEach(cat => {
    cat.items.forEach((_, i) => { c[`${cat.id}_${i}`] = null }) // null=unchecked, true=pass, false=fail
  })
  return c
}

function initAccessories() {
  const a = {}
  ACCESSORIES_LIST.forEach(acc => { a[acc.id] = false })
  return a
}

function parseStoredData(notesStr) {
  try {
    const parsed = JSON.parse(notesStr)
    if (parsed && parsed.__pdi_structured) return parsed
  } catch {}
  return null
}

// ── PDI Detail page ──────────────────────────────────────────────────────────
function PDIDetail({ report, onBack, onUpdate }) {
  const stored = parseStoredData(report.notes)
  const [status,       setStatus]       = useState(report.status || 'Pending')
  const [inspector,    setInspector]    = useState(report.inspector || '')
  const [freeNotes,    setFreeNotes]    = useState(stored?.freeNotes || (stored ? '' : (report.notes || '')))
  const [checklist,    setChecklist]    = useState(stored?.checklist || initChecklist())
  const [accessories,  setAccessories]  = useState(stored?.accessories || initAccessories())
  const [activeTab,    setActiveTab]    = useState('exterior')
  const [saving,       setSaving]       = useState(false)
  const [saved,        setSaved]        = useState(false)
  const [resetting,    setResetting]    = useState(false)

  const _cu = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const canAct = ['Super Admin', 'Admin'].includes(_cu.role)

  // Read-only when order has moved past PDI OR user is Manager/Staff
  const isEditable = canAct && (!report.order_stage || report.order_stage === 'PDI')

  // computed progress
  const allItems = Object.values(checklist)
  const checked  = allItems.filter(v => v !== null).length
  const passed   = allItems.filter(v => v === true).length
  const failed   = allItems.filter(v => v === false).length
  const pct      = allItems.length ? Math.round((checked / allItems.length) * 100) : 0

  const selAcc = useMemo(() => ACCESSORIES_LIST.filter(a => accessories[a.id]), [accessories])

  const notesPayload = useMemo(() =>
    JSON.stringify({ __pdi_structured: true, checklist, accessories, freeNotes }),
    [checklist, accessories, freeNotes]
  )

  const tick = useCallback((key, val) => {
    setChecklist(p => ({ ...p, [key]: p[key] === val ? null : val }))
  }, [])

  const [donePopup, setDonePopup] = useState(null) // { status, passed }

  async function handleSave() {
    if (!inspector.trim()) {
      alert('Inspector Name is mandatory. Please enter the inspector name before saving.')
      return
    }
    setSaving(true)
    try {
      const res = await axios.put(`/api/pdi/${report.id}`, { status, inspector, notes: notesPayload })
      onUpdate({ ...report, status, inspector, notes: notesPayload, confirmed_order: res.data.confirmed_order })
      setDonePopup({ status, advanced: !!res.data.confirmed_order })
      setTimeout(() => {
        setDonePopup(null)
        onBack()
      }, 2800)
    } catch { alert('Failed to update PDI') }
    finally { setSaving(false) }
  }

  async function handleReset() {
    if (!window.confirm('Reset this PDI? Clears checklist, accessories, inspector and notes.')) return
    setResetting(true)
    try {
      await axios.post(`/api/pdi/${report.id}/reset`)
      setStatus('Pending'); setInspector(''); setFreeNotes('')
      setChecklist(initChecklist()); setAccessories(initAccessories())
      onUpdate({ ...report, status: 'Pending', inspector: null, notes: null })
    } catch { alert('Failed to reset PDI') }
    finally { setResetting(false) }
  }

  const ds = displayStatus(status)
  const activeCat = PDI_CATEGORIES.find(c => c.id === activeTab)

  return (
    <div className="space-y-6">
      {/* -- PDI Saved Popup -- */}
      {donePopup && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative w-80 bg-white rounded-2xl shadow-2xl overflow-hidden">
            <div className={`h-1.5 w-full ${donePopup.status === 'Passed' ? 'bg-emerald-500' : donePopup.status === 'Failed' ? 'bg-rose-500' : 'bg-blue-500'}`} />
            <div className="px-6 py-6 text-center">
              <div className={`w-16 h-16 rounded-full mx-auto flex items-center justify-center mb-4 ${donePopup.status === 'Passed' ? 'bg-emerald-50' : donePopup.status === 'Failed' ? 'bg-rose-50' : 'bg-blue-50'}`}>
                {donePopup.status === 'Passed' ? (
                  <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                ) : donePopup.status === 'Failed' ? (
                  <svg className="w-8 h-8 text-rose-500" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                ) : (
                  <svg className="w-8 h-8 text-blue-500" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                )}
              </div>
              <h3 className="text-base font-extrabold text-gray-900 mb-1">PDI Report Saved</h3>
              <p className="text-xs text-gray-500 mb-1">
                <span className={`font-bold ${donePopup.status === 'Passed' ? 'text-emerald-600' : donePopup.status === 'Failed' ? 'text-rose-600' : 'text-blue-600'}`}>{donePopup.status}</span>
                {inspector ? ` � Inspector: ${inspector}` : ''}
              </p>
              {donePopup.advanced && (
                <div className="mt-3 flex items-center gap-2 bg-emerald-50 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-700">
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 7l5 5-5 5"/></svg>
                  Order advanced to Accounts stage
                </div>
              )}
              <p className="text-[10px] text-gray-400 mt-4">Redirecting to PDI list�</p>
              <div className="mt-2 h-1 bg-gray-100 rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${donePopup.status === 'Passed' ? 'bg-emerald-500' : donePopup.status === 'Failed' ? 'bg-rose-500' : 'bg-blue-500'}`}
                  style={{width:'100%', animation:'shrink 2.8s linear forwards'}} />
              </div>
            </div>
          </div>
          <style>{`@keyframes shrink { from { width:100% } to { width:0% } }`}</style>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <nav className="flex items-center gap-1.5 text-xs text-gray-400 mb-1">
            <button onClick={onBack} className="hover:text-[#1a3a6b] transition-colors">PDI Management</button>
            <span>›</span>
            <span className="text-[#1a3a6b] font-semibold">Inspection Detail</span>
          </nav>
          <h2 className="text-2xl font-bold text-[#1a3a6b]">PDI Inspection — {report.vehicle || 'Vehicle'}</h2>
          <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-2 flex-wrap">
            <span>{report.reg || ''} · Order #{report.order_id ? String(report.order_id).padStart(4,'0') : '—'} · Customer: {report.customer_name || '—'}</span>
            {report.assigned_staff && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded-full text-[9px] font-bold border border-indigo-100">
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                {report.assigned_staff}
              </span>
            )}
          </p>
        </div>
        <button onClick={onBack} className="flex items-center gap-2 text-xs font-semibold text-gray-500 border border-gray-200 px-4 py-2 rounded-lg hover:bg-gray-50">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
          Back
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── LEFT sidebar ── */}
        <div className="xl:col-span-1 space-y-4">

          {/* Vehicle card */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="h-40 bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center">
              <img src={getVehicleImage(report.vehicle, report.image_url)} alt={report.vehicle} className="h-full w-full object-contain p-3" />
            </div>
            <div className="p-4">
              <h3 className="text-sm font-extrabold text-gray-900">{report.vehicle || 'Unknown'}</h3>
              <p className="text-xs text-gray-400">{report.reg || '—'}</p>
              {report.colour && <span className="mt-1.5 inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">{report.colour}</span>}
              <div className="mt-3 pt-3 border-t border-gray-50 grid grid-cols-2 gap-2 text-xs">
                <div><p className="text-gray-400">Type</p><p className="font-semibold text-gray-700 capitalize">{report.vehicle_type || '—'}</p></div>
                <div><p className="text-gray-400">Yard</p><p className="font-semibold text-gray-700 truncate">{report.yard_name || '—'}</p></div>
                <div><p className="text-gray-400">Booked</p><p className="font-semibold text-gray-700">{fmt(report.order_date)}</p></div>
                <div><p className="text-gray-400">Delivery</p><p className="font-semibold text-gray-700 capitalize">{report.delivery_type || '—'}</p></div>
                {report.assigned_staff && (
                  <div className="col-span-2">
                    <p className="text-gray-400">Assigned Staff</p>
                    <p className="font-bold text-indigo-700 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                      {report.assigned_staff}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Progress ring summary */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-3">Inspection Progress</p>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 shrink-0">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 56 56">
                  <circle cx="28" cy="28" r="22" fill="none" stroke="#f3f4f6" strokeWidth="6"/>
                  <circle cx="28" cy="28" r="22" fill="none" stroke="#1a3a6b" strokeWidth="6"
                    strokeDasharray={`${2 * Math.PI * 22}`}
                    strokeDashoffset={`${2 * Math.PI * 22 * (1 - pct / 100)}`}
                    strokeLinecap="round" style={{transition:'stroke-dashoffset 0.4s'}}/>
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold text-[#1a3a6b]">{pct}%</span>
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex gap-2"><span className="w-2 h-2 rounded-full bg-emerald-500 mt-0.5 shrink-0"/><span className="text-gray-600">Passed: <b>{passed}</b></span></div>
                <div className="flex gap-2"><span className="w-2 h-2 rounded-full bg-rose-500 mt-0.5 shrink-0"/><span className="text-gray-600">Failed: <b>{failed}</b></span></div>
                <div className="flex gap-2"><span className="w-2 h-2 rounded-full bg-gray-300 mt-0.5 shrink-0"/><span className="text-gray-600">Remaining: <b>{allItems.length - checked}</b></span></div>
              </div>
            </div>
          </div>

          {/* PDI Overall Status */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Overall PDI Result</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { val:'Pending',    label:'Pending',   cls:'border-orange-200 text-orange-600 bg-orange-50',  act:'border-orange-500 bg-orange-100' },
                { val:'Inspecting', label:'In Progress',cls:'border-blue-200 text-blue-600 bg-blue-50',      act:'border-blue-600 bg-blue-100' },
                { val:'Passed',     label:'✓ Passed',  cls:'border-emerald-200 text-emerald-700 bg-emerald-50',act:'border-emerald-600 bg-emerald-100' },
                { val:'Failed',     label:'✗ Failed',  cls:'border-rose-200 text-rose-600 bg-rose-50',       act:'border-rose-600 bg-rose-100' },
              ].map(o => (
                <button key={o.val} onClick={() => setStatus(o.val)}
                  className={`py-2 rounded-xl border-2 text-xs font-bold transition-all ${status===o.val ? o.act+' ring-2 ring-offset-1 ring-current' : o.cls}`}>
                  {o.label}
                </button>
              ))}
            </div>
            <div>
              <label className="block text-[10px] font-bold text-pink-600 uppercase tracking-wider mb-1.5">Inspector Name</label>
              <input value={inspector} onChange={e => setInspector(e.target.value)} placeholder="e.g. Ramesh Kumar"
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={handleReset} disabled={resetting||saving||!isEditable}
                className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 disabled:opacity-50">
                {resetting ? '...' : '↺ Reset'}
              </button>
              <button onClick={handleSave} disabled={saving||resetting||!isEditable}
                className="flex-1 py-2 rounded-xl text-white text-xs font-bold hover:opacity-90 disabled:opacity-60"
                style={{backgroundColor:'#1a3a6b'}}>
                {saving ? 'Saving...' : saved ? '✓ Saved!' : 'Save PDI Report'}
              </button>
            </div>
            {!isEditable && (<p className="text-[10px] font-bold text-amber-600 bg-amber-50 rounded-lg px-3 py-1.5 text-center">Completed � Moved to Accounts stage (read-only)</p>)}
              {status === 'Passed' && (
              <p className="text-[10px] text-emerald-600 font-semibold text-center">✓ Order will advance to Accessories stage</p>
            )}
          </div>
        </div>

        {/* ── RIGHT main panel ── */}
        <div className="xl:col-span-2 space-y-4">

          {/* Category tabs */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <div className="flex overflow-x-auto border-b border-gray-100">
              {PDI_CATEGORIES.map(cat => {
                const catPassed = cat.items.filter((_,i) => checklist[`${cat.id}_${i}`] === true).length
                const catFailed = cat.items.filter((_,i) => checklist[`${cat.id}_${i}`] === false).length
                return (
                  <button key={cat.id} onClick={() => setActiveTab(cat.id)}
                    className={`flex-shrink-0 flex flex-col items-center gap-0.5 px-5 py-3 text-xs font-bold border-b-2 transition-all ${
                      activeTab===cat.id ? 'border-[#1a3a6b] text-[#1a3a6b] bg-blue-50/40' : 'border-transparent text-gray-400 hover:text-gray-600'
                    }`}>
                    <span className="text-base leading-none">{cat.icon}</span>
                    <span className="mt-1 leading-tight text-center" style={{fontSize:'10px'}}>{cat.label.split(' ')[0]}</span>
                    <div className="flex gap-1 mt-0.5">
                      {catPassed > 0 && <span className="bg-emerald-100 text-emerald-700 text-[9px] font-bold px-1.5 rounded-full">{catPassed}✓</span>}
                      {catFailed > 0 && <span className="bg-rose-100 text-rose-700 text-[9px] font-bold px-1.5 rounded-full">{catFailed}✗</span>}
                    </div>
                  </button>
                )
              })}
              <button onClick={() => setActiveTab('accessories')}
                className={`flex-shrink-0 flex flex-col items-center gap-0.5 px-5 py-3 text-xs font-bold border-b-2 transition-all ${
                  activeTab==='accessories' ? 'border-[#1a3a6b] text-[#1a3a6b] bg-blue-50/40' : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}>
                <span className="text-base leading-none">🎁</span>
                <span className="mt-1 leading-tight" style={{fontSize:'10px'}}>Accessories</span>
                {selAcc.length > 0 && <span className="bg-blue-100 text-blue-700 text-[9px] font-bold px-1.5 rounded-full mt-0.5">{selAcc.length}</span>}
              </button>
            </div>

            {/* Checklist items */}
            {activeTab !== 'accessories' && activeCat && (
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-gray-800">{activeCat.icon} {activeCat.label}</h3>
                  <span className="text-xs text-gray-400">{activeCat.items.length} checks</span>
                </div>
                <div className="space-y-2">
                  {activeCat.items.map((item, i) => {
                    const key = `${activeCat.id}_${i}`
                    const val = checklist[key]
                    return (
                      <div key={key} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                        val===true  ? 'bg-emerald-50 border-emerald-100' :
                        val===false ? 'bg-rose-50 border-rose-100' :
                        'bg-gray-50 border-gray-100'
                      }`}>
                        <span className="flex-1 text-xs font-medium text-gray-700">{item}</span>
                        <div className="flex gap-1.5 shrink-0">
                          <button onClick={() => tick(key, true)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold transition-all ${
                              val===true ? 'bg-emerald-500 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-300 hover:border-emerald-400 hover:text-emerald-500'
                            }`}>✓</button>
                          <button onClick={() => tick(key, false)}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold transition-all ${
                              val===false ? 'bg-rose-500 text-white shadow-sm' : 'bg-white border border-gray-200 text-gray-300 hover:border-rose-400 hover:text-rose-500'
                            }`}>✗</button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Accessories panel */}
            {activeTab === 'accessories' && (
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-gray-800">🎁 Accessories Fitment</h3>
                    <p className="text-[10px] text-gray-400 mt-0.5">Tick items that have been fitted / handed over to customer</p>
                  </div>
                  <span className="text-xs font-bold text-[#1a3a6b]">{selAcc.length} selected</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ACCESSORIES_LIST.map(acc => (
                    <label key={acc.id} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      accessories[acc.id] ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-100 hover:border-gray-200'
                    }`}>
                      <input type="checkbox" checked={!!accessories[acc.id]}
                        onChange={() => setAccessories(p => ({...p, [acc.id]: !p[acc.id]}))}
                        className="w-3.5 h-3.5 accent-[#1a3a6b] shrink-0" />
                      <span className={`text-xs font-medium leading-tight ${
                        accessories[acc.id] ? 'text-[#1a3a6b] font-semibold' : 'text-gray-600'
                      }`}>{acc.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Additional remarks */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Additional Remarks / Findings</label>
            <textarea value={freeNotes} onChange={e => setFreeNotes(e.target.value)} rows={3}
              placeholder="Any extra findings, defects noted, or customer special requests..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-xs text-gray-800 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] font-medium resize-none" />
          </div>

          {/* Accessories summary if any selected */}
          {selAcc.length > 0 && (
            <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
              <p className="text-[10px] font-bold text-pink-700 uppercase tracking-wider mb-2">Accessories to be fitted ({selAcc.length})</p>
              <div className="flex flex-wrap gap-1.5">
                {selAcc.map(a => (
                  <span key={a.id} className="px-2.5 py-1 bg-white border border-blue-200 text-blue-700 text-[10px] font-semibold rounded-full">{a.label}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
// ── PDI List ─────────────────────────────────────────────────────────────────
const CHASSIS = ['MAT7429105','MAT1830492','MAT9028341','MAT6617204','MAT5503881']
const INV_BASE = ['INV-2024-882','INV-2024-912','INV-2024-754','INV-2024-331','INV-2024-605']

function augment(r, i) {
  return {
    ...r,
    inv_no:      INV_BASE[i % INV_BASE.length],
    chassis_no:  CHASSIS[i % CHASSIS.length],
    year:        r.year || 2026,
  }
}

const STATUS_FILTERS = ['All', 'Pending', 'Inspecting', 'Passed', 'Failed']

export default function PDI() {
  const [reports,       setReports]       = useState([])
  const [search,        setSearch]        = useState('')
  const [statusFilter,  setStatusFilter]  = useState('All')
  const [loading,       setLoading]       = useState(true)
  const [detail,        setDetail]        = useState(null)
  const [page,          setPage]          = useState(1)
  const [selectedIds,   setSelectedIds]   = useState([])
  const PER_PAGE = 8

  const currentUser = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()
  const isSuperAdmin = currentUser.role === 'Super Admin'

  useEffect(() => {
    axios.get('/api/pdi')
      .then(res => setReports(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function handleUpdate(updated) {
    setReports(prev => prev.map(r => r.id === updated.id ? { ...r, ...updated } : r))
    setDetail(prev => prev ? { ...prev, ...updated } : null)
  }

  async function handleDelete(id, e) {
    e.stopPropagation()
    if (!window.confirm('Delete this PDI record? This cannot be undone.')) return
    try {
      await axios.delete(`/api/pdi/${id}`)
      setReports(prev => prev.filter(r => r.id !== id))
      setSelectedIds(prev => prev.filter(x => x !== id))
    } catch (err) { alert(err.response?.data?.error || 'Delete failed') }
  }

  async function handleBulkDelete() {
    if (!selectedIds.length) return
    if (!window.confirm(`Delete ${selectedIds.length} PDI record(s)? This cannot be undone.`)) return
    try {
      await axios.delete('/api/pdi/bulk', { data: { ids: selectedIds } })
      setReports(prev => prev.filter(r => !selectedIds.includes(r.id)))
      setSelectedIds([])
    } catch (err) { alert(err.response?.data?.error || 'Bulk delete failed') }
  }

  function toggleSelect(id, e) {
    e.stopPropagation()
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  function toggleAll(ids) {
    setSelectedIds(prev => prev.length === ids.length ? [] : ids)
  }

  const augmented = useMemo(() => reports.map(augment), [reports])
  const filtered  = useMemo(() => augmented.filter(r => {
    const q = search.toLowerCase()
    const matchSearch = !q ||
      r.vehicle?.toLowerCase().includes(q) ||
      r.reg?.toLowerCase().includes(q) ||
      r.customer_name?.toLowerCase().includes(q) ||
      String(r.order_id || '').includes(q)
    const matchStatus = statusFilter === 'All' || r.status === statusFilter
    return matchSearch && matchStatus
  }), [augmented, search, statusFilter])
  const totalPages = useMemo(() => Math.max(1, Math.ceil(filtered.length / PER_PAGE)), [filtered.length])
  const paginated  = useMemo(() => filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE), [filtered, page])

  if (detail) {
    return <PDIDetail report={detail} onBack={() => setDetail(null)} onUpdate={handleUpdate} />
  }

  const counts = { Pending: 0, Inspecting: 0, Passed: 0, Failed: 0 }
  augmented.forEach(r => { if (counts[r.status] !== undefined) counts[r.status]++ })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-[28px] font-bold text-[#1a3a6b]">PDI Management</h2>
        <p className="text-sm text-gray-500 font-medium mt-0.5">Pre-delivery inspection tracking for all ordered vehicles.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Pending',     count: counts.Pending,    color: 'text-orange-600', bg: 'bg-orange-50',  filter: 'Pending' },
          { label: 'In Progress', count: counts.Inspecting, color: 'text-blue-600',   bg: 'bg-blue-50',    filter: 'Inspecting' },
          { label: 'Passed',      count: counts.Passed,     color: 'text-emerald-600',bg: 'bg-emerald-50', filter: 'Passed' },
          { label: 'Failed',      count: counts.Failed,     color: 'text-rose-600',   bg: 'bg-rose-50',    filter: 'Failed' },
        ].map(s => (
          <button key={s.label} onClick={() => { setStatusFilter(statusFilter === s.filter ? 'All' : s.filter); setPage(1) }}
            className={`bg-white rounded-xl border shadow-sm px-5 py-4 flex items-center gap-4 w-full text-left transition-all ${statusFilter === s.filter ? 'border-[#1a3a6b] ring-1 ring-[#1a3a6b]' : 'border-gray-100 hover:border-gray-300'}`}>
            <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center`}>
              <span className={`text-lg font-extrabold ${s.color}`}>{s.count}</span>
            </div>
            <p className="text-sm font-semibold text-gray-600">{s.label}</p>
          </button>
        ))}
      </div>
      {/* Table card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Card header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {STATUS_FILTERS.map(f => (
              <button key={f} onClick={() => { setStatusFilter(f); setPage(1) }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  statusFilter === f ? 'bg-[#1a3a6b] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}>
                {f}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            {/* Bulk delete toolbar — Super Admin only */}
            {isSuperAdmin && selectedIds.length > 0 && (
              <button onClick={handleBulkDelete}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                Delete {selectedIds.length} Selected
              </button>
            )}
            <div className="relative">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z"/></svg>
              <input type="text" placeholder="Search vehicle, customer..." value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                className="bg-gray-50 border border-gray-200 rounded-lg pl-9 pr-4 py-2 text-xs font-semibold text-gray-600 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b] w-56" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="p-16 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#1a3a6b] border-t-transparent mb-3" />
            <p className="text-sm text-gray-400">Loading PDI reports...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <p className="font-semibold text-gray-600 text-sm">No PDI reports found</p>
            <p className="text-xs text-gray-400 mt-1">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-100 bg-gray-50/50">
                  {isSuperAdmin && (
                    <th className="px-4 py-3.5">
                      <input type="checkbox"
                        checked={selectedIds.length === paginated.length && paginated.length > 0}
                        onChange={() => toggleAll(paginated.map(r => r.id))}
                        className="w-3.5 h-3.5 accent-[#1a3a6b] cursor-pointer" />
                    </th>
                  )}
                  <th className="px-6 py-3.5">Vehicle</th>
                  <th className="px-6 py-3.5">Order</th>
                  <th className="px-6 py-3.5">Customer</th>
                  <th className="px-6 py-3.5">Inspector</th>
                  <th className="px-6 py-3.5">PDI Status</th>
                  <th className="px-6 py-3.5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {paginated.map(r => (
                  <tr key={r.id} className={`hover:bg-gray-50/70 transition-colors cursor-pointer ${
                    selectedIds.includes(r.id) ? 'bg-blue-50/40' : ''
                  }`} onClick={() => setDetail(r)}>
                    {isSuperAdmin && (
                      <td className="px-4 py-4" onClick={e => e.stopPropagation()}>
                        <input type="checkbox" checked={selectedIds.includes(r.id)}
                          onChange={e => toggleSelect(r.id, e)}
                          className="w-3.5 h-3.5 accent-[#1a3a6b] cursor-pointer" />
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-10 rounded-lg overflow-hidden bg-gradient-to-br from-blue-50 to-slate-100 flex-shrink-0 flex items-center justify-center">
                          <img src={getVehicleImage(r.vehicle, r.image_url)} alt={r.vehicle} className="w-full h-full object-contain" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{r.vehicle || 'Unknown'}</p>
                          <p className="text-xs text-gray-400">{r.reg || r.inv_no}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-[#1a3a6b]">
                      {r.order_id ? `#ORD-${String(r.order_id).padStart(4,'0')}` : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-6 py-4">
                      {r.customer_name ? (
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{r.customer_name}</p>
                          {r.phone && <p className="text-xs text-gray-400">{r.phone}</p>}
                        </div>
                      ) : <span className="text-xs text-gray-300">—</span>}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{r.inspector || <span className="text-gray-300">Unassigned</span>}</td>
                    <td className="px-6 py-4">
                      <StatusBadge s={r.status} />
                      {r.order_stage && r.order_stage !== 'PDI' && (
                        <span className="block mt-1 text-[9px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full">
                          Moved: {r.order_stage}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={e => { e.stopPropagation(); setDetail(r) }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors text-[#1a3a6b] bg-blue-50 hover:bg-blue-100">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                          {r.order_stage && r.order_stage !== "PDI" ? "View" : "Edit"}
                        </button>
                        {isSuperAdmin && (
                          <button onClick={e => handleDelete(r.id, e)}
                            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                            Del
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {filtered.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
            <p className="text-xs text-gray-400">Showing {Math.min((page-1)*PER_PAGE+1, filtered.length)}–{Math.min(page*PER_PAGE, filtered.length)} of {filtered.length}</p>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1}
                className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 disabled:opacity-30">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(n => (
                <button key={n} onClick={() => setPage(n)}
                  className={`w-8 h-8 rounded-full text-xs font-bold transition-colors ${n===page?'bg-[#1a3a6b] text-white':'text-gray-500 hover:bg-gray-100'}`}>
                  {n}
                </button>
              ))}
              <button onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page===totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 disabled:opacity-30">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}




