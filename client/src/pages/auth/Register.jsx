import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import axios from 'axios'

export default function Register() {
  const navigate = useNavigate()
  const [mode, setMode]         = useState('signup')
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  function redirect(role) {
    if (role === 'Driver') { window.location.href = '/driver'; return }
    navigate('/showroom')
  }

  async function handleSignUp(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const regRes = await axios.post('/api/auth/register', { name, email, password })
      const user  = regRes.data.user
      const token = regRes.data.token
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      redirect(user.role)
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Email might already exist.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSignIn(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await axios.post('/api/auth/login', { email, password })
      const user  = res.data.user
      const token = res.data.token

      if (!['Customer', 'Driver', 'user'].includes(user.role)) {
        setError('Admin accounts must use the admin login page.')
        setLoading(false)
        return
      }

      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
      redirect(user.role)
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">

      {/* Left panel */}
      <div className="hidden lg:flex flex-col justify-between w-[420px] p-10 relative overflow-hidden"
        style={{ background: 'linear-gradient(160deg, #1a3a6b 0%, #1e4fa0 100%)' }}>
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full opacity-10 bg-white" />
        <div className="absolute top-20 -right-16 w-64 h-64 rounded-full opacity-5 bg-white" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-white font-extrabold text-lg tracking-wider">QNL MOBILITY</span>
        </div>

        <div className="relative z-10 space-y-5">
          <h2 className="text-3xl font-extrabold text-white leading-tight">
            Your vehicle journey<br />starts here.
          </h2>
          <p className="text-sm text-blue-200 leading-relaxed">
            Browse, book, and track your vehicle — all in one place.
          </p>
        </div>

        <p className="relative z-10 text-xs text-blue-300 font-medium">
          © {new Date().getFullYear()} QNL Mobility Ltd. All rights reserved.
        </p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center bg-white px-8">
        <div className="w-full max-w-sm">

          {/* Tab toggle */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-8">
            <button
              onClick={() => { setMode('signup'); setError('') }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'signup' ? 'bg-white text-[#1a3a6b] shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
              Create Account
            </button>
            <button
              onClick={() => { setMode('signin'); setError('') }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all ${mode === 'signin' ? 'bg-white text-[#1a3a6b] shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}>
              Sign In
            </button>
          </div>

          {mode === 'signup' ? (
            <>
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">Create your account</h3>
                <p className="text-sm text-gray-400 mt-1">Sign up to get started.</p>
              </div>

              {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium">{error}</div>}

              <form onSubmit={handleSignUp} className="space-y-4">
                <input type="text" placeholder="Full Name" value={name} required
                  onChange={e => setName(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                <input type="email" placeholder="Email Address" value={email} required
                  onChange={e => setEmail(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} placeholder="Password" value={password} required
                    onChange={e => setPassword(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 pr-11 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                  <button type="button" tabIndex={-1} onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      {showPass
                        ? <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.477 10.477A3 3 0 0013.5 13.5M6.343 6.343A9.956 9.956 0 003 12c1.664 3.771 5.403 6 9 6a9.956 9.956 0 005.657-1.757M9.88 4.122A9.956 9.956 0 0112 4c3.597 0 7.336 2.229 9 6a10.05 10.05 0 01-1.342 2.33" />
                        : <><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                      }
                    </svg>
                  </button>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full py-3 rounded-full text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: '#1a3a6b' }}>
                  {loading ? 'Creating account...' : 'Create Account'}
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">Welcome back</h3>
                <p className="text-sm text-gray-400 mt-1">Sign in to your account.</p>
              </div>

              {error && <div className="mb-4 px-4 py-3 bg-red-50 border border-red-100 text-red-600 rounded-xl text-sm font-medium">{error}</div>}

              <form onSubmit={handleSignIn} className="space-y-4">
                <input type="email" placeholder="Email Address" value={email} required
                  onChange={e => setEmail(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} placeholder="Password" value={password} required
                    onChange={e => setPassword(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-4 py-3 pr-11 text-sm text-gray-700 placeholder-gray-400 focus:outline-none focus:border-[#1a3a6b]" />
                  <button type="button" tabIndex={-1} onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      {showPass
                        ? <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.477 10.477A3 3 0 0013.5 13.5M6.343 6.343A9.956 9.956 0 003 12c1.664 3.771 5.403 6 9 6a9.956 9.956 0 005.657-1.757M9.88 4.122A9.956 9.956 0 0112 4c3.597 0 7.336 2.229 9 6a10.05 10.05 0 01-1.342 2.33" />
                        : <><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></>
                      }
                    </svg>
                  </button>
                </div>
                <button type="submit" disabled={loading}
                  className="w-full py-3 rounded-full text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-60"
                  style={{ backgroundColor: '#1a3a6b' }}>
                  {loading ? 'Signing in...' : 'Sign In'}
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </button>
              </form>
            </>
          )}

          <div className="mt-8 text-center">
            <p className="text-xs text-gray-400">
              Admin staff?{' '}
              <Link to="/login" className="font-semibold text-[#1a3a6b] hover:underline">Admin Login →</Link>
            </p>
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-gray-400 text-xs select-none">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            SECURE 256-BIT ENCRYPTED
          </div>
        </div>
      </div>
    </div>
  )
}
