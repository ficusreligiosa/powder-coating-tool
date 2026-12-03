import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  BrandMark,
  HomeIcon,
  FlaskIcon,
  PlusCircleIcon,
  PackageIcon,
  SlidersIcon,
  MenuIcon,
  CloseIcon,
} from './Icons'

const menuItems = {
  admin: [
    { path: '/', label: 'Dashboard', Icon: HomeIcon },
    { path: '/samples', label: 'Samples', Icon: FlaskIcon },
    { path: '/samples/add', label: 'Add Sample', Icon: PlusCircleIcon },
    { path: '/orders', label: 'Orders', Icon: PackageIcon },
    { path: '/admin', label: 'Admin', Icon: SlidersIcon },
  ],
  data_entry: [
    { path: '/', label: 'Dashboard', Icon: HomeIcon },
    { path: '/samples', label: 'Samples', Icon: FlaskIcon },
    { path: '/samples/add', label: 'Add Sample', Icon: PlusCircleIcon },
  ],
  calculation: [
    { path: '/', label: 'Dashboard', Icon: HomeIcon },
    { path: '/samples', label: 'Samples', Icon: FlaskIcon },
    { path: '/orders', label: 'Orders', Icon: PackageIcon },
  ],
  salesperson: [
    { path: '/', label: 'Dashboard', Icon: HomeIcon },
    { path: '/samples/add', label: 'New Request', Icon: PlusCircleIcon },
    { path: '/samples', label: 'My Requests', Icon: FlaskIcon },
  ],
}

export default function Layout({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const items = menuItems[user.role] || menuItems.data_entry

  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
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

  const initial = (user.full_name || user.username || 'U').charAt(0).toUpperCase()
  const roleLabel = user.role ? user.role.replace('_', ' ') : 'Member'

  return (
    <div className="min-h-screen bg-white text-ink flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white border-b border-hairline">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 h-16 md:h-20 flex items-center justify-between gap-4">
          {/* Left: Brand Wordmark */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <BrandMark className="w-8 h-8" />
            <div className="leading-tight">
              <span className="block text-[16px] font-semibold tracking-tight text-ink">
                Surface Paints
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-muted">
                Powder Coating
              </span>
            </div>
          </Link>

          {/* Center: Product-style Navigation Tabs */}
          <nav className="hidden md:flex items-center gap-7 h-full" aria-label="Primary">
            {items.map(({ path, label, Icon }) => {
              const active = location.pathname === path
              return (
                <Link
                  key={path}
                  to={path}
                  className={`relative h-full inline-flex items-center gap-2 text-[15px] transition-colors ${
                    active
                      ? 'text-ink font-semibold'
                      : 'text-muted font-medium hover:text-ink'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{label}</span>
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Right: Account Pill + Mobile Drawer Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="inline-flex items-center gap-3 bg-white border border-hairline rounded-full py-1.5 pl-3.5 pr-1.5 hover:shadow-float transition-shadow"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                <MenuIcon className="w-4 h-4 text-ink" />
                <span className="w-8 h-8 rounded-full bg-ink text-white text-xs font-semibold flex items-center justify-center">
                  {initial}
                </span>
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-60 bg-white border border-hairline rounded-card shadow-float py-2 z-40">
                  <div className="px-4 py-3 border-b border-hairline-soft">
                    <p className="text-sm font-semibold text-ink truncate">
                      {user.full_name || user.username}
                    </p>
                    <p className="text-xs text-muted capitalize mt-0.5">{roleLabel}</p>
                  </div>
                  <div className="py-1">
                    {items.map(({ path, label }) => (
                      <button
                        key={path}
                        type="button"
                        onClick={() => {
                          navigate(path)
                          setMenuOpen(false)
                        }}
                        className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-surface-soft ${
                          location.pathname === path
                            ? 'font-semibold text-ink'
                            : 'font-normal text-body'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-hairline-soft pt-1 mt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2.5 text-sm font-medium text-error hover:bg-surface-soft transition-colors"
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
              className="md:hidden w-10 h-10 rounded-full border border-hairline flex items-center justify-center text-ink hover:bg-surface-soft transition-colors"
              aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
            >
              {mobileNavOpen ? <CloseIcon className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Sheet */}
        {mobileNavOpen && (
          <div className="md:hidden border-t border-hairline-soft bg-white px-4 py-3 space-y-1">
            {items.map(({ path, label, Icon }) => {
              const active = location.pathname === path
              return (
                <Link
                  key={path}
                  to={path}
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-surface-soft text-ink font-semibold'
                      : 'text-muted hover:text-ink hover:bg-surface-soft'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  <span>{label}</span>
                </Link>
              )
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-7 sm:py-9">
          {children}
        </div>
      </main>
    </div>
  )
}
