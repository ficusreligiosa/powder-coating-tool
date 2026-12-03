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
  ArrowRightIcon,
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

  const fetchStats = useCallback(async () => {
    setStatsLoading(true)
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const pendingRes = await axios.get(`${API}/samples/pending`, { headers })
      setPendingCount(pendingRes.data.length)

      const samplesRes = await axios.get(`${API}/samples/?duration=1`, { headers })
      const samples = samplesRes.data

      let totalProducts = 0
      let orderedProducts = 0
      samples.forEach((s) => {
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
  }, [token])

  const fetchPending = useCallback(async () => {
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const res = await axios.get(`${API}/samples/pending`, { headers })
      setPendingSamples(res.data)
      setPendingCount(res.data.length)
    } catch (err) {
      console.error(err)
    }
  }, [token])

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
      fetchPending()
      fetchStats()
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
      sub: 'Waiting for completion',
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
      label: 'Add Sample',
      to: '/samples/add',
      Icon: PlusCircleIcon,
      roles: ['data_entry', 'admin', 'salesperson'],
      desc: 'Record a new sample request',
      primary: true,
    },
    {
      label: 'View Samples',
      to: '/samples',
      Icon: FlaskIcon,
      roles: ['data_entry', 'calculation', 'admin', 'salesperson'],
      desc: 'Browse and filter all samples',
    },
    {
      label: 'Fill Orders',
      to: '/orders',
      Icon: PackageIcon,
      roles: ['calculation', 'admin'],
      desc: 'Update order quantities & notes',
    },
    {
      label: 'Admin Panel',
      to: '/admin',
      Icon: SlidersIcon,
      roles: ['admin'],
      desc: 'Users, parties, cities & CSV import',
    },
  ].filter((a) => a.roles.includes(user.role))

  return (
    <Layout>
      <div className="space-y-10">
        {/* Welcome */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink">
              Good day, {user.full_name?.split(' ')[0] || user.username}
            </h1>
            <p className="text-sm text-muted mt-1">
              Overview of sample requests and recent conversions.
            </p>
          </div>
          {(user.role === 'admin' || user.role === 'data_entry' || user.role === 'salesperson') && (
            <Link
              to="/samples/add"
              className="inline-flex items-center justify-center gap-2 bg-rausch hover:bg-rausch-active text-white text-sm font-medium rounded-full px-5 py-2.5 transition-colors self-start sm:self-auto"
            >
              <PlusCircleIcon className="w-4 h-4" />
              New Request
            </Link>
          )}
        </div>

        {success && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-lg border border-[#b7e1b9] bg-[#f4fbf4] text-[#008a05] text-sm font-medium">
            <CheckIcon className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="ds-card p-6">
              <p className="text-[13px] font-medium text-muted">{stat.label}</p>
              <p
                className={`text-[38px] font-semibold tracking-[-0.03em] leading-[1.1] mt-3 tabular-nums ${
                  statsLoading ? 'text-muted-soft' : 'text-ink'
                }`}
              >
                {stat.value}
              </p>
              <p className="text-[13px] text-muted mt-2">{stat.sub}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <section>
          <h2 className="text-[20px] font-semibold tracking-[-0.01em] text-ink mb-4">
            Quick actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {actions.map(({ label, to, Icon, desc }) => (
              <Link
                key={label}
                to={to}
                className="ds-card p-5 hover:shadow-float transition-shadow flex flex-col justify-between gap-4 group"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-full bg-surface-strong text-ink flex items-center justify-center">
                    <Icon className="w-[18px] h-[18px]" />
                  </div>
                  <ArrowRightIcon className="w-4 h-4 text-muted-soft group-hover:text-ink transition-colors" />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-ink">{label}</h3>
                  <p className="text-[13px] text-muted mt-0.5">{desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Pending Queue — Data Entry / Admin */}
        {(user.role === 'data_entry' || user.role === 'admin') && (
          <section>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="text-[20px] font-semibold tracking-[-0.01em] text-ink">
                Pending queue
              </h2>
              <span className="text-sm text-muted">
                {pendingSamples.length} {pendingSamples.length === 1 ? 'sample' : 'samples'}
              </span>
            </div>

            {pendingSamples.length === 0 ? (
              <div className="ds-card p-10 text-center">
                <div className="w-10 h-10 rounded-full bg-surface-strong text-ink mx-auto flex items-center justify-center mb-3">
                  <CheckIcon className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-ink">All caught up</p>
                <p className="text-sm text-muted mt-1">There are no pending samples right now.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingSamples.map((sample) => (
                  <div key={sample.id} className="ds-card p-5 sm:p-6">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
                      <div className="flex-1 min-w-0">
                        {/* Status + Date */}
                        <div className="flex items-center gap-3 flex-wrap mb-2.5">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#fef8eb] text-[#9a5b00] border border-[#f5d896]">
                            Pending
                          </span>
                          <span className="text-[13px] text-muted">
                            {new Date(sample.order_received_date).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        {/* Salesperson + City */}
                        <div className="flex items-center gap-3 flex-wrap">
                          <p className="text-[16px] font-semibold text-ink">
                            {sample.sales_person_name || '—'}
                          </p>
                          {sample.city_name && sample.city_name !== '—' && (
                            <span className="inline-flex items-center gap-1 text-xs text-muted bg-surface-soft border border-hairline-soft px-2.5 py-0.5 rounded-full">
                              <MapPinIcon className="w-3 h-3" />
                              {sample.city_name}
                            </span>
                          )}
                        </div>

                        {/* Products */}
                        <div className="flex flex-wrap gap-2 mt-3">
                          {sample.products?.map((p) => (
                            <span
                              key={p.id}
                              className="text-[13px] bg-surface-soft text-ink border border-hairline-soft px-3 py-1 rounded-full font-medium"
                            >
                              {p.product_name} · {p.quantity}
                            </span>
                          ))}
                        </div>

                        {/* Salesperson Remark */}
                        {sample.salesperson_remark && (
                          <p className="text-[13px] text-body mt-3 border-l-2 border-hairline pl-3">
                            {sample.salesperson_remark}
                          </p>
                        )}

                        {/* Completion Remark Input */}
                        <div className="mt-4">
                          <input
                            type="text"
                            placeholder="Add remark (optional)..."
                            value={remark[sample.id] || ''}
                            onChange={(e) =>
                              setRemark((r) => ({ ...r, [sample.id]: e.target.value }))
                            }
                            className="ds-input-compact w-full max-w-sm"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => markComplete(sample.id)}
                        disabled={completing === sample.id}
                        className="inline-flex items-center justify-center gap-2 bg-ink hover:bg-[#000000] text-white text-sm font-medium rounded-lg px-4 h-10 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 self-start"
                      >
                        <CheckIcon className="w-4 h-4" />
                        {completing === sample.id ? 'Marking...' : 'Mark complete'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </Layout>
  )
}
