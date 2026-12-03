import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import Layout from '../components/Layout'
import { API } from '../config'
import {
  PlusCircleIcon,
  FlaskIcon,
  PackageIcon,
  SlidersIcon,
  CheckIcon,
  MapPinIcon,
  ChevronRightIcon,
} from '../components/Icons'

export default function Dashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')
  const token = localStorage.getItem('token')

  const [pendingSamples, setPendingSamples] = useState([])
  const [remark, setRemark] = useState({})
  const [completing, setCompleting] = useState(null)
  const [success, setSuccess] = useState('')

  const [statsLoading, setStatsLoading] = useState(true)
  const [pendingCount, setPendingCount] = useState(0)
  const [ordersThisMonth, setOrdersThisMonth] = useState(0)
  const [conversionRate, setConversionRate] = useState(null)

  const refreshAll = useCallback(async () => {
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const [pendingRes, samplesRes] = await Promise.all([
        axios.get(`${API}/samples/pending`, { headers }),
        axios.get(`${API}/samples/?duration=1`, { headers }),
      ])
      setPendingCount(pendingRes.data.length)
      if (user.role === 'data_entry' || user.role === 'admin') {
        setPendingSamples(pendingRes.data)
      }

      let totalProducts = 0
      let orderedProducts = 0
      samplesRes.data.forEach((s) => {
        s.products?.forEach((p) => {
          totalProducts++
          if (p.order_detail?.order_yes_no === true) orderedProducts++
        })
      })
      setOrdersThisMonth(orderedProducts)
      setConversionRate(
        totalProducts > 0 ? ((orderedProducts / totalProducts) * 100).toFixed(1) : 0
      )
    } catch (err) {
      console.error('Stats fetch error:', err)
    } finally {
      setStatsLoading(false)
    }
  }, [token, user.role])

  useEffect(() => {
    let active = true
    const headers = { Authorization: `Bearer ${token}` }
    const init = async () => {
      try {
        const [pendingRes, samplesRes] = await Promise.all([
          axios.get(`${API}/samples/pending`, { headers }),
          axios.get(`${API}/samples/?duration=1`, { headers }),
        ])
        if (!active) return
        setPendingCount(pendingRes.data.length)
        if (user.role === 'data_entry' || user.role === 'admin') {
          setPendingSamples(pendingRes.data)
        }

        let totalProducts = 0
        let orderedProducts = 0
        samplesRes.data.forEach((s) => {
          s.products?.forEach((p) => {
            totalProducts++
            if (p.order_detail?.order_yes_no === true) orderedProducts++
          })
        })
        setOrdersThisMonth(orderedProducts)
        setConversionRate(
          totalProducts > 0 ? ((orderedProducts / totalProducts) * 100).toFixed(1) : 0
        )
      } catch (err) {
        console.error('Stats fetch error:', err)
      } finally {
        if (active) setStatsLoading(false)
      }
    }
    init()
    return () => {
      active = false
    }
  }, [token, user.role])

  const markComplete = async (sampleId) => {
    setCompleting(sampleId)
    const headers = { Authorization: `Bearer ${token}` }
    try {
      await axios.put(
        `${API}/samples/${sampleId}/complete`,
        { shushil_remark: remark[sampleId] || '' },
        { headers }
      )
      setSuccess('Sample marked as complete.')
      setTimeout(() => setSuccess(''), 3000)
      refreshAll()
    } catch (err) {
      console.error(err)
    } finally {
      setCompleting(null)
    }
  }

  const stats = [
    {
      label: 'Pending samples',
      value: statsLoading ? '—' : pendingCount,
      sub: 'Awaiting completion',
    },
    {
      label: 'Orders received',
      value: statsLoading ? '—' : ordersThisMonth,
      sub: 'Last 30 days',
    },
    {
      label: 'Conversion rate',
      value: statsLoading ? '—' : conversionRate !== null ? `${conversionRate}%` : '—',
      sub: 'Last 30 days',
    },
  ]

  const actions = [
    {
      label: 'New Request',
      to: '/samples/add',
      Icon: PlusCircleIcon,
      roles: ['data_entry', 'admin', 'salesperson'],
      desc: 'Log a new powder coating sample request for a party.',
    },
    {
      label: 'Samples',
      to: '/samples',
      Icon: FlaskIcon,
      roles: ['data_entry', 'calculation', 'admin', 'salesperson'],
      desc: 'Filter and review all submitted samples by date or city.',
    },
    {
      label: 'Orders',
      to: '/orders',
      Icon: PackageIcon,
      roles: ['calculation', 'admin'],
      desc: 'Record order confirmations, kg quantities, and conversion.',
    },
    {
      label: 'Admin',
      to: '/admin',
      Icon: SlidersIcon,
      roles: ['admin'],
      desc: 'Manage team members, parties, stations, and CSV imports.',
    },
  ].filter((a) => a.roles.includes(user.role))

  const canAdd =
    user.role === 'admin' || user.role === 'data_entry' || user.role === 'salesperson'

  return (
    <Layout fullBleed>
      {/* Tile 1: Dark Overview Tile (#272729) */}
      <section className="bg-apple-tile-1 text-white py-14 sm:py-20">
        <div className="max-w-[1024px] mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h1 className="text-[34px] sm:text-[40px] font-semibold leading-[1.1] tracking-[-0.01em] text-white">
              Welcome, {user.full_name?.split(' ')[0] || user.username}.
            </h1>
            <p className="text-[21px] sm:text-[24px] font-light leading-[1.35] text-apple-body-muted mt-3">
              Powder coating sample requests and conversions at a glance.
            </p>

            <div className="flex items-center justify-center gap-4 flex-wrap mt-7">
              {canAdd && (
                <Link to="/samples/add" className="apple-btn-primary">
                  New sample request
                </Link>
              )}
              <Link
                to="/samples"
                className="inline-flex items-center gap-1 text-[17px] tracking-[-0.374px] text-apple-sky hover:underline"
              >
                <span>Browse all samples</span>
                <ChevronRightIcon className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* 3-Column Dark Tile Metrics (micro-step #2a2a2c) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-12">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="bg-apple-tile-2 px-6 py-6 text-center sm:text-left"
              >
                <p className="text-[14px] tracking-[-0.224px] text-apple-body-muted">
                  {stat.label}
                </p>
                <p className="text-[40px] font-semibold leading-[1.1] tracking-[-0.02em] text-white mt-2 tabular-nums">
                  {stat.value}
                </p>
                <p className="text-[12px] tracking-[-0.12px] text-apple-ink-48 mt-2">
                  {stat.sub}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tile 2: Parchment Workspace Cards (#f5f5f7) */}
      <section className="bg-apple-parchment py-14 sm:py-20">
        <div className="max-w-[1024px] mx-auto px-4 sm:px-6">
          <h2 className="text-[30px] sm:text-[34px] font-semibold leading-[1.2] tracking-[-0.374px] text-apple-ink mb-8">
            Workspace.
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {actions.map(({ label, to, Icon, desc }) => (
              <Link
                key={label}
                to={to}
                className="apple-utility-card p-6 flex flex-col justify-between gap-6 transition-transform active:scale-[0.98] group"
              >
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-full bg-apple-parchment text-apple-ink flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-[17px] font-semibold leading-[1.24] tracking-[-0.374px] text-apple-ink">
                      {label}
                    </h3>
                    <p className="text-[14px] leading-[1.43] tracking-[-0.224px] text-apple-ink-48 mt-1.5">
                      {desc}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[14px] tracking-[-0.224px] text-apple-blue group-hover:underline">
                  <span>Open</span>
                  <ChevronRightIcon className="w-3.5 h-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Tile 3: Pure White Pending Queue (#ffffff) — Data Entry / Admin */}
      {(user.role === 'data_entry' || user.role === 'admin') && (
        <section className="bg-white py-14 sm:py-20">
          <div className="max-w-[1024px] mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-8">
              <h2 className="text-[30px] sm:text-[34px] font-semibold leading-[1.2] tracking-[-0.374px] text-apple-ink">
                Pending queue.
              </h2>
              <span className="text-[14px] tracking-[-0.224px] text-apple-ink-48">
                {pendingSamples.length}{' '}
                {pendingSamples.length === 1 ? 'sample waiting' : 'samples waiting'}
              </span>
            </div>

            {success && (
              <div className="mb-6 flex items-center gap-2 px-4 py-3 rounded-sm border border-[#248a3d]/30 bg-[#f2fbf4] text-[#1a7431] text-[14px]">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {pendingSamples.length === 0 ? (
              <div className="apple-utility-card p-10 text-center bg-apple-parchment border-apple-hairline">
                <p className="text-[17px] font-semibold tracking-[-0.374px] text-apple-ink">
                  All caught up.
                </p>
                <p className="text-[14px] tracking-[-0.224px] text-apple-ink-48 mt-1">
                  There are no pending samples waiting for completion.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingSamples.map((sample) => (
                  <div key={sample.id} className="apple-utility-card p-6">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap mb-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] bg-apple-parchment text-apple-ink-80 border border-apple-hairline">
                            Pending
                          </span>
                          <span className="text-[12px] tracking-[-0.12px] text-apple-ink-48">
                            {new Date(sample.order_received_date).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                          <p className="text-[17px] font-semibold tracking-[-0.374px] text-apple-ink">
                            {sample.sales_person_name || '—'}
                          </p>
                          {sample.city_name && sample.city_name !== '—' && (
                            <span className="inline-flex items-center gap-1 text-[12px] text-apple-ink-80 bg-apple-parchment px-2.5 py-0.5 rounded-full">
                              <MapPinIcon className="w-3 h-3" />
                              {sample.city_name}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 mt-3">
                          {sample.products?.map((p) => (
                            <span
                              key={p.id}
                              className="text-[14px] tracking-[-0.224px] bg-apple-parchment text-apple-ink px-3 py-1 rounded-full"
                            >
                              {p.product_name} · {p.quantity}
                            </span>
                          ))}
                        </div>

                        {sample.salesperson_remark && (
                          <p className="text-[14px] leading-[1.43] tracking-[-0.224px] text-apple-ink-80 mt-3 border-l-2 border-apple-hairline pl-3">
                            {sample.salesperson_remark}
                          </p>
                        )}

                        <div className="mt-4">
                          <input
                            type="text"
                            placeholder="Add remark (optional)..."
                            value={remark[sample.id] || ''}
                            onChange={(e) =>
                              setRemark((r) => ({ ...r, [sample.id]: e.target.value }))
                            }
                            className="apple-input-compact w-full max-w-sm"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => markComplete(sample.id)}
                        disabled={completing === sample.id}
                        className="apple-btn-primary shrink-0 self-start"
                      >
                        {completing === sample.id ? 'Marking...' : 'Mark complete'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Apple Parchment Footer */}
      <footer className="bg-apple-parchment border-t border-apple-hairline py-8">
        <div className="max-w-[1024px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] tracking-[-0.12px] text-apple-ink-48">
          <span>Surface Paints Pvt. Ltd. · Powder Coating Sample Management</span>
          <span>Copyright 2026</span>
        </div>
      </footer>
    </Layout>
  )
}
