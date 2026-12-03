import { useState, useEffect } from 'react'
import axios from 'axios'
import { useNavigate } from 'react-router-dom'
import { API } from '../config'
import { BrandMark } from '../components/Icons'

export default function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    // Pre-warm sleeping Render instance while user types credentials
    axios.get(`${API}/auth/me`).catch(() => {})
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await axios.post(`${API}/auth/login`, {
        username,
        password,
      })
      localStorage.setItem('token', res.data.access_token)
      localStorage.setItem('user', JSON.stringify(res.data.user))
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-ferrari-canvas text-white flex flex-col">
      {/* Top Nav on Dark */}
      <header className="h-16 border-b border-ferrari-elevated">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 h-full flex items-center justify-between">
          <div className="inline-flex items-center gap-3">
            <BrandMark className="w-8 h-8" />
            <span className="text-[13px] font-semibold tracking-[0.65px] uppercase text-white">
              Surface Paints
            </span>
          </div>
          <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
            Powder Coating Operations
          </span>
        </div>
      </header>

      {/* Atmospheric Dark Access Panel */}
      <main
        className="flex-1 flex items-center justify-center px-4 py-12"
        style={{ background: 'linear-gradient(180deg, #242424 0%, #181818 55%)' }}
      >
        <div className="w-full max-w-[460px] bg-ferrari-canvas border border-ferrari-elevated">
          {/* Rosso Corsa top precision accent bar */}
          <div className="h-[3px] bg-ferrari-red w-full" />

          <div className="p-8 sm:p-10">
            <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-3">
              Team Access
            </p>
            <h1 className="text-[36px] font-medium leading-[1.15] tracking-[-0.36px] text-white">
              Sign in
            </h1>
            <p className="text-[14px] text-ferrari-body mt-2 mb-8">
              Enter your credentials to access sample telemetry and orders.
            </p>

            {error && (
              <div
                role="alert"
                className="mb-6 px-4 py-3 border border-ferrari-warning bg-ferrari-red/10 text-white text-[13px]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="ferrari-input-dark"
                  placeholder="Enter username"
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="ferrari-input-dark"
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="ferrari-btn-primary w-full"
                >
                  {loading ? 'Authenticating...' : 'Enter Workspace'}
                </button>
              </div>
            </form>

            <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted mt-8">
              Surface Paints Pvt. Ltd. · 2026
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
