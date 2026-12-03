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
    <div className="min-h-screen bg-white flex flex-col">
      {/* Minimal Header */}
      <header className="border-b border-hairline">
        <div className="max-w-[1280px] mx-auto px-6 h-20 flex items-center">
          <div className="flex items-center gap-2.5">
            <BrandMark className="w-8 h-8" />
            <span className="text-[16px] font-semibold tracking-tight text-ink">
              Surface Paints
            </span>
          </div>
        </div>
      </header>

      {/* Centered Login Dialog Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[440px] bg-white border border-hairline rounded-card shadow-float overflow-hidden">
          <div className="px-6 py-5 border-b border-hairline-soft">
            <h1 className="text-[16px] font-semibold text-ink text-center">
              Log in to Surface Paints
            </h1>
          </div>

          <div className="p-6 sm:p-7">
            <h2 className="text-[22px] font-medium tracking-[-0.02em] text-ink mb-1">
              Welcome back
            </h2>
            <p className="text-sm text-muted mb-6">
              Powder coating sample and order tracking
            </p>

            {error && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 rounded-lg border border-[#f5c2b8] bg-[#fff5f4] text-error text-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="ds-input"
                  placeholder="Enter username"
                  autoComplete="username"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-ink mb-1.5"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="ds-input"
                  placeholder="Enter password"
                  autoComplete="current-password"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="ds-btn-primary w-full mt-2"
              >
                {loading ? 'Logging in...' : 'Continue'}
              </button>
            </form>

            <p className="text-center text-[13px] text-muted mt-6">
              Surface Paints Pvt. Ltd. · 2026
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
