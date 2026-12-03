import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { BrandMark, MenuIcon, CloseIcon } from './Icons'

const menuItems = {
  admin: [
    { path: '/', label: 'Overview' },
    { path: '/samples', label: 'Samples' },
    { path: '/samples/add', label: 'New Request' },
    { path: '/orders', label: 'Orders' },
    { path: '/admin', label: 'Admin' },
  ],
  data_entry: [
    { path: '/', label: 'Overview' },
    { path: '/samples', label: 'Samples' },
    { path: '/samples/add', label: 'New Request' },
  ],
  calculation: [
    { path: '/', label: 'Overview' },
    { path: '/samples', label: 'Samples' },
    { path: '/orders', label: 'Orders' },
  ],
  salesperson: [
    { path: '/', label: 'Overview' },
    { path: '/samples/add', label: 'New Request' },
    { path: '/samples', label: 'My Requests' },
  ],
}

export default function Layout({ children, fullBleed = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const items = menuItems[user.role] || menuItems.data_entry

  const [accountOpen, setAccountOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const accountRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  const roleLabel = user.role ? user.role.replace('_', ' ') : 'Member'

  return (
    <div className="min-h-screen bg-ferrari-canvas text-white flex flex-col">
      {/* Top Nav on Dark (64px) */}
      <header className="sticky top-0 z-40 h-16 bg-ferrari-canvas border-b border-ferrari-elevated">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 h-full flex items-center justify-between gap-6">
          {/* Left: Shield Emblem + Wordmark */}
          <Link to="/" className="inline-flex items-center gap-3 shrink-0">
            <BrandMark className="w-8 h-8" />
            <div className="leading-tight">
              <span className="block text-[13px] font-semibold tracking-[0.65px] uppercase text-white">
                Surface Paints
              </span>
              <span className="hidden sm:block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                Scuderia Coatings
              </span>
            </div>
          </Link>

          {/* Center: Uppercase Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 h-full" aria-label="Primary">
            {items.map((item) => {
              const active = location.pathname === item.path
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`relative h-full inline-flex items-center text-[13px] font-semibold leading-[1.4] tracking-[0.65px] uppercase transition-colors ${
                    active ? 'text-white' : 'text-ferrari-body hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-ferrari-red" />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Right: Account Utility + Mobile Hamburger */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className="inline-flex items-center gap-2.5 border border-ferrari-elevated hover:border-white px-4 h-10 text-[12px] font-semibold tracking-[0.65px] uppercase text-white transition-colors"
              >
                <span>{user.full_name?.split(' ')[0] || user.username || 'Account'}</span>
                <span className="w-1.5 h-1.5 bg-ferrari-red" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-ferrari-canvas border border-ferrari-elevated shadow-ferrari py-2 z-50">
                  <div className="px-4 py-3 border-b border-ferrari-elevated">
                    <p className="text-[14px] font-medium text-white truncate">
                      {user.full_name || user.username}
                    </p>
                    <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mt-1">
                      {roleLabel}
                    </p>
                  </div>
                  <div className="py-1">
                    {items.map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          navigate(item.path)
                          setAccountOpen(false)
                        }}
                        className={`w-full text-left px-4 py-2.5 text-[12px] font-semibold tracking-[0.65px] uppercase transition-colors hover:bg-ferrari-elevated ${
                          location.pathname === item.path ? 'text-ferrari-red' : 'text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-ferrari-elevated pt-1 mt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2.5 text-[12px] font-semibold tracking-[0.65px] uppercase text-ferrari-red hover:bg-ferrari-elevated transition-colors"
                    >
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              className="md:hidden w-10 h-10 border border-ferrari-elevated flex items-center justify-center text-white hover:border-white transition-colors"
              aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
            >
              {mobileNavOpen ? (
                <CloseIcon className="w-4 h-4" />
              ) : (
                <MenuIcon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden bg-ferrari-canvas border-b border-ferrari-elevated px-4 py-3 space-y-1">
            {items.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileNavOpen(false)}
                className={`block px-3 py-3 text-[13px] font-semibold tracking-[0.65px] uppercase border-l-2 ${
                  location.pathname === item.path
                    ? 'border-ferrari-red text-white bg-ferrari-elevated/40'
                    : 'border-transparent text-ferrari-body'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {fullBleed ? (
          children
        ) : (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 py-8 sm:py-12">
            {children}
          </div>
        )}
      </main>

      {/* Dark Editorial Footer */}
      <footer className="bg-ferrari-canvas border-t border-ferrari-elevated py-12 px-4 sm:px-6 lg:px-12">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark className="w-6 h-6" />
            <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-white">
              Surface Paints Pvt. Ltd.
            </span>
          </div>
          <div className="flex items-center gap-6 text-[13px] text-ferrari-body">
            <Link to="/samples" className="hover:text-white transition-colors">
              Samples
            </Link>
            <Link to="/samples/add" className="hover:text-white transition-colors">
              New Request
            </Link>
            <span className="text-ferrari-muted">Powder Coating Operations · 2026</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
