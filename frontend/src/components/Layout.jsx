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

  const currentItem = items.find((i) => i.path === location.pathname) || items[0]
  const canAddSample =
    user.role === 'admin' || user.role === 'data_entry' || user.role === 'salesperson'
  const roleLabel = user.role ? user.role.replace('_', ' ') : 'Member'

  return (
    <div className="min-h-screen bg-apple-parchment text-apple-ink flex flex-col">
      {/* Row 1: Pure Black Global Nav (44px) */}
      <nav
        className="bg-black text-white h-[44px] w-full z-40"
        aria-label="Global navigation"
      >
        <div className="max-w-[1024px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[12px] tracking-[-0.12px] text-white/90 hover:text-white transition-colors shrink-0"
          >
            <BrandMark className="w-[18px] h-[18px]" />
            <span className="font-semibold">Surface Paints</span>
          </Link>

          {/* Desktop Global Links */}
          <div className="hidden md:flex items-center gap-7">
            {items.map((item) => {
              const active = location.pathname === item.path
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`text-[12px] leading-none tracking-[-0.12px] transition-colors ${
                    active ? 'text-white' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              )
            })}
          </div>

          {/* Right Account + Mobile Menu */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                className="text-[12px] leading-none tracking-[-0.12px] text-white/80 hover:text-white transition-colors py-1"
              >
                {user.full_name?.split(' ')[0] || user.username || 'Account'}
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2.5 w-56 bg-white border border-apple-hairline rounded-lg py-2 z-50 text-apple-ink">
                  <div className="px-4 py-2.5 border-b border-apple-divider-soft">
                    <p className="text-[14px] font-semibold text-apple-ink truncate">
                      {user.full_name || user.username}
                    </p>
                    <p className="text-[12px] text-apple-ink-48 capitalize mt-0.5">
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
                        className={`w-full text-left px-4 py-2 text-[14px] transition-colors hover:bg-apple-parchment ${
                          location.pathname === item.path
                            ? 'font-semibold text-apple-ink'
                            : 'font-normal text-apple-ink-80'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-apple-divider-soft pt-1 mt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-[14px] text-apple-blue hover:bg-apple-parchment transition-colors"
                    >
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              className="md:hidden text-white/85 hover:text-white p-1"
              aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileNavOpen ? (
                <CloseIcon className="w-4 h-4" />
              ) : (
                <MenuIcon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Dropdown Drawer */}
      {mobileNavOpen && (
        <div className="md:hidden bg-black text-white px-4 pb-4 pt-1 border-t border-white/10 space-y-1 z-40">
          {items.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileNavOpen(false)}
              className={`block py-2 text-[14px] ${
                location.pathname === item.path ? 'text-white font-semibold' : 'text-white/75'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}

      {/* Row 2: Frosted Sub-Nav (52px) */}
      <div className="sticky top-0 z-30 h-[52px] bg-apple-parchment/80 backdrop-blur-[20px] backdrop-saturate-[180%] border-b border-black/[0.08]">
        <div className="max-w-[1024px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-4">
          <span className="text-[21px] font-semibold leading-[1.19] tracking-[0.231px] text-apple-ink">
            {currentItem?.label || 'Powder Coating'}
          </span>

          <div className="flex items-center gap-4">
            <Link
              to="/samples"
              className="hidden sm:inline text-[12px] tracking-[-0.12px] text-apple-ink-80 hover:text-apple-blue transition-colors"
            >
              Browse samples
            </Link>
            {canAddSample && location.pathname !== '/samples/add' && (
              <Link
                to="/samples/add"
                className="inline-flex items-center justify-center bg-apple-blue text-white text-[12px] leading-none tracking-[-0.12px] rounded-full px-3.5 py-2 transition-transform active:scale-95"
              >
                New Request
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1">
        {fullBleed ? (
          children
        ) : (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
            {children}
          </div>
        )}
      </main>
    </div>
  )
}
