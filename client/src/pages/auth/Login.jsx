import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const ROLES = ['Super Admin', 'Admin', 'Manager', 'Staff']

export default function Login() {
  const navigate = useNavigate()
  const [mode, setMode]         = useState('signin')
  const [role, setRole]         = useState('Admin')
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSignIn(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const loginRes = await axios.post('/api/auth/login', { email, password })
      let user  = loginRes.data.user
      const token = loginRes.data.token

      if (user.role === 'Driver') {
        localStorage.setItem('token', token)
        localStorage.setItem('user', JSON.stringify(user))
        window.location.href = '/driver'
        return
      }

      if (!ROLES.includes(user.role)) {
        setError('This login is for admin staff only.')
        setLoading(false)
        return
      }

      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSignUp(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const regRes = await axios.post('/api/auth/register', { name, email, password })
      let user  = regRes.data.user
      const token = regRes.data.token

      const profileRes = await axios.put(
        '/api/auth/profile',
        { role },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      user = profileRes.data

      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Email might already exist.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden">

      {/* Left panel */}
      <div
        className="hidden md:flex md:w-5/12 relative flex-col justify-center px-14 overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #1a3a6b 0%, #1e4fa0 100%)' }}
      >
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }} />
        <div className="absolute -bottom-10 -left-10 w-56 h-56 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
        <div className="relative z-10">
          <h1 className="text-4xl font-bold text-white mb-3">QNL Mobility</h1>
          <p className="text-blue-200 text-sm leading-relaxed">Admin &amp; Staff Management Console</p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center bg-white px-8">
        <div className="w-full max-w-sm">

          {/* Tab toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
            <button
              onClick={() => { setMode('signin'); setError('') }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'signin' ? 'bg-white text-[#1a3a6b] shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
              Sign In
            </button>
            <button
              onClick={() => { setMode('signup'); setError('') }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'signup' ? 'bg-white text-[#1a3a6b] shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 px-4 py-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          {mode === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-blue-400"
              />
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 pr-11 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-blue-400"
                />
                <button type="button" onClick={() => setShowPass(v => !v)} tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    {showPass
                      ? <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.477 10.477A3 3 0 0013.5 13.5M6.343 6.343A9.956 9.956 0 003 12c1.664 3.771 5.403 6 9 6a9.956 9.956 0 005.657-1.757M9.88 4.122A9.956 9.956 0 0112 4c3.597 0 7.336 2.229 9 6a10.05 10.05 0 01-1.342 2.33" />
                      : <><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                    }
                  </svg>
                </button>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60"
                style={{ backgroundColor: '#1a3a6b' }}
              >
                {loading ? 'Please wait...' : 'Sign In'}
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-4">
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-blue-400"
              />
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-blue-400"
              />
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 pr-11 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-blue-400"
                />
                <button type="button" onClick={() => setShowPass(v => !v)} tabIndex={-1}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    {showPass
                      ? <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.477 10.477A3 3 0 0013.5 13.5M6.343 6.343A9.956 9.956 0 003 12c1.664 3.771 5.403 6 9 6a9.956 9.956 0 005.657-1.757M9.88 4.122A9.956 9.956 0 0112 4c3.597 0 7.336 2.229 9 6a10.05 10.05 0 01-1.342 2.33" />
                      : <><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                    }
                  </svg>
                </button>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Access Role</label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 bg-white focus:outline-none focus:border-blue-400 appearance-none cursor-pointer"
                >
                  {ROLES.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-full text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60"
                style={{ backgroundColor: '#1a3a6b' }}
              >
                {loading ? 'Creating account...' : 'Create Account'}
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </button>
            </form>
          )}

          {/* Secure badge */}
          <div className="mt-6 flex flex-col items-center gap-2">
            <div className="flex items-center gap-1.5 text-gray-400 text-xs">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0-1.105.895-2 2-2s2 .895 2 2v1H10v-1c0-1.105.895-2 2-2zm-4 1v1a6 6 0 0012 0v-1" />
                <rect x="5" y="11" width="14" height="10" rx="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              SECURE 256-BIT ENCRYPTED LOGIN
            </div>
            <p className="text-xs text-gray-400">
              Technical issues?{' '}
              <a href="#" className="text-blue-500 hover:underline">Contact ERP Support</a>
            </p>
          </div>

        </div>
      </div>
    </div>
  )
}
