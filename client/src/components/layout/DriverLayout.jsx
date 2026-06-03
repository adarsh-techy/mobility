import { useState } from 'react'
import { useNavigate, Outlet } from 'react-router-dom'
import axios from 'axios'

export default function DriverLayout() {
  const navigate = useNavigate()
  const user = (() => { try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} } })()

  function handleLogout() {
    axios.post('/api/auth/logout').catch(() => {})
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/register')
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top bar */}
      <header className="bg-[#1a3a6b] text-white px-6 py-3.5 flex items-center justify-between shrink-0 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4.5 h-4.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l1.5-4.5A2 2 0 016.4 5h11.2a2 2 0 011.9 1.5L21 11M3 11h18M3 11v5a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-5" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold tracking-wide leading-none">QNL Mobility</p>
            <p className="text-[10px] text-blue-200 font-semibold tracking-widest uppercase mt-0.5">Driver Portal</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 bg-white/10 px-3.5 py-2 rounded-xl">
            <div className="w-7 h-7 rounded-full bg-white/20 text-white flex items-center justify-center font-bold text-xs shrink-0">
              {user.name?.[0]?.toUpperCase() || 'D'}
            </div>
            <div className="leading-none">
              <p className="text-xs font-bold text-white">{user.name || 'Driver'}</p>
              <p className="text-[9px] text-blue-200 font-semibold uppercase tracking-wider mt-0.5">Driver</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            title="Logout"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 min-h-0 overflow-y-auto bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
