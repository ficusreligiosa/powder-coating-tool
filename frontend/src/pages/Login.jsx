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
    <div className="min-h-screen bg-apple-parchment flex flex-col">
      {/* Global Nav Bar */}
      <header className="bg-black text-white h-[44px] w-full">
        <div className="max-w-[1024px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-[12px] tracking-[-0.12px] text-white">
            <BrandMark className="w-[18px] h-[18px]" />
            <span className="font-semibold">Surface Paints</span>
          </div>
          <span className="text-[12px] tracking-[-0.12px] text-white/70">
            Powder Coating
          </span>
        </div>
      </header>

      {/* Sign In Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[440px] apple-utility-card p-7 sm:p-9">
          <div className="mb-7">
            <h1 className="text-[34px] font-semibold leading-[1.15] tracking-[-0.374px] text-apple-ink">
              Sign in.
            </h1>
            <p className="text-[17px] leading-[1.44] tracking-[-0.374px] text-apple-ink-48 mt-2">
              Manage powder coating samples and orders.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 px-4 py-3 rounded-sm border border-[#e00b41]/30 bg-[#fff5f5] text-[#c13515] text-[14px] tracking-[-0.224px]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="login-username"
                className="block text-[14px] font-semibold tracking-[-0.224px] text-apple-ink mb-1.5"
              >
                Username
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="apple-input"
                placeholder="Username"
                autoComplete="username"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[14px] font-semibold tracking-[-0.224px] text-apple-ink mb-1.5"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="apple-input"
                placeholder="Password"
                autoComplete="current-password"
                required
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="apple-btn-primary w-full py-3"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </div>
          </form>

          <p className="text-center text-[12px] tracking-[-0.12px] text-apple-ink-48 mt-7">
            Surface Paints Pvt. Ltd. · 2026
          </p>
        </div>
      </main>
    </div>
  )
}
