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

  const actions = [
    {
      label: 'New Request',
      to: '/samples/add',
      Icon: PlusCircleIcon,
      roles: ['data_entry', 'admin', 'salesperson'],
      desc: 'Log a new powder coating sample request.',
    },
    {
      label: 'Samples',
      to: '/samples',
      Icon: FlaskIcon,
      roles: ['data_entry', 'calculation', 'admin', 'salesperson'],
      desc: 'Review sample history across stations and durations.',
    },
    {
      label: 'Orders',
      to: '/orders',
      Icon: PackageIcon,
      roles: ['calculation', 'admin'],
      desc: 'Confirm conversions and record order kg quantities.',
    },
    {
      label: 'Admin',
      to: '/admin',
      Icon: SlidersIcon,
      roles: ['admin'],
      desc: 'Manage users, parties, cities, and CSV imports.',
    },
  ].filter((a) => a.roles.includes(user.role))

  const canAdd =
    user.role === 'admin' || user.role === 'data_entry' || user.role === 'salesperson'

  return (
    <Layout fullBleed>
      {/* Band 1: Dark Cinema Hero + Spec / Race Position Telemetry */}
      <section
        className="text-white py-16 sm:py-24 border-b border-ferrari-elevated"
        style={{ background: 'linear-gradient(180deg, #2a2a2a 0%, #181818 65%)' }}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-4">
              Live Telemetry · Surface Paints
            </p>
            <h1 className="text-[40px] sm:text-[56px] font-medium leading-[1.1] tracking-[-1.12px] text-white">
              Welcome back, {user.full_name?.split(' ')[0] || user.username}
            </h1>
            <p className="text-[16px] font-medium leading-[1.4] tracking-[0.08px] text-ferrari-body mt-4 max-w-xl">
              Track sample dispatches, completion queues, and party order conversion across every
              territory.
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-8">
              {canAdd && (
                <Link to="/samples/add" className="ferrari-btn-primary">
                  New Sample Request
                </Link>
              )}
              <Link to="/samples" className="ferrari-btn-outline-dark">
                Browse Samples
              </Link>
            </div>
          </div>

          {/* Spec & Race-Position Telemetry Strip */}
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-ferrari-elevated mt-16 pt-6 gap-8 md:gap-0">
            <div className="md:pr-8 md:border-r md:border-ferrari-elevated py-4">
              <p className="text-[56px] sm:text-[72px] font-bold leading-none tracking-[-1.6px] text-ferrari-red tabular-nums">
                {statsLoading ? '—' : pendingCount}
              </p>
              <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-white mt-4">
                Pending Samples
              </p>
              <p className="text-[13px] text-ferrari-body mt-1">Awaiting completion</p>
            </div>

            <div className="md:px-8 md:border-r md:border-ferrari-elevated py-4">
              <p className="text-[56px] sm:text-[72px] font-bold leading-none tracking-[-1.6px] text-white tabular-nums">
                {statsLoading ? '—' : ordersThisMonth}
              </p>
              <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-white mt-4">
                Orders Received
              </p>
              <p className="text-[13px] text-ferrari-body mt-1">Last 30 days</p>
            </div>

            <div className="md:pl-8 py-4">
              <p className="text-[56px] sm:text-[72px] font-bold leading-none tracking-[-1.6px] text-white tabular-nums">
                {statsLoading ? '—' : conversionRate !== null ? `${conversionRate}%` : '—'}
              </p>
              <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-white mt-4">
                Conversion Rate
              </p>
              <p className="text-[13px] text-ferrari-body mt-1">Last 30 days</p>
            </div>
          </div>
        </div>
      </section>

      {/* Band 2: Dark Elevated Workspace Modules (#303030 driver-card style) */}
      <section className="bg-ferrari-canvas py-16 sm:py-20">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-2">
                Departments
              </p>
              <h2 className="text-[32px] sm:text-[36px] font-medium leading-[1.2] tracking-[-0.36px] text-white">
                Workspace Modules
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {actions.map(({ label, to, Icon, desc }, idx) => (
              <Link
                key={label}
                to={to}
                className="bg-ferrari-elevated border border-ferrari-elevated hover:border-white p-6 flex flex-col justify-between gap-8 transition-colors group"
              >
                <div>
                  <div className="flex items-center justify-between mb-6">
                    <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                      0{idx + 1}
                    </span>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-[18px] font-bold leading-[1.2] text-white">{label}</h3>
                  <p className="text-[14px] leading-[1.5] text-ferrari-body mt-2">{desc}</p>
                </div>

                <div className="flex items-center gap-2 text-[12px] font-bold tracking-[1.4px] uppercase text-white group-hover:text-ferrari-red transition-colors">
                  <span>Open</span>
                  <ArrowRightIcon className="w-4 h-4" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Band 3: White Editorial Light Band — Pending Queue (Data Entry / Admin) */}
      {(user.role === 'data_entry' || user.role === 'admin') && (
        <section className="bg-white text-ferrari-canvas py-16 sm:py-24">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-ferrari-light-hairline mb-8">
              <div>
                <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-2">
                  Dispatch Queue
                </p>
                <h2 className="text-[32px] sm:text-[36px] font-medium leading-[1.2] tracking-[-0.36px] text-ferrari-canvas">
                  Pending Samples
                </h2>
              </div>
              <span className="ferrari-badge-pill">
                {pendingSamples.length} {pendingSamples.length === 1 ? 'Sample' : 'Samples'}
              </span>
            </div>

            {success && (
              <div className="mb-6 flex items-center gap-2.5 px-4 py-3 border border-ferrari-success bg-ferrari-success/5 text-ferrari-success text-[14px] font-medium">
                <CheckIcon className="w-4 h-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {pendingSamples.length === 0 ? (
              <div className="border border-ferrari-light-hairline bg-ferrari-light-soft p-12 text-center">
                <p className="text-[18px] font-bold text-ferrari-canvas">Queue Clear</p>
                <p className="text-[14px] text-ferrari-muted mt-1">
                  All submitted sample requests have been completed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-ferrari-light-hairline border-t border-b border-ferrari-light-hairline">
                {pendingSamples.map((sample) => (
                  <div key={sample.id} className="py-6">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 flex-wrap mb-2">
                          <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold tracking-[1.1px] uppercase bg-ferrari-red text-white">
                            Pending
                          </span>
                          <span className="text-[12px] text-ferrari-muted">
                            {new Date(sample.order_received_date).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                          <p className="text-[18px] font-bold text-ferrari-canvas">
                            {sample.sales_person_name || '—'}
                          </p>
                          {sample.city_name && sample.city_name !== '—' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-canvas bg-ferrari-light-strong px-2.5 py-1">
                              <MapPinIcon className="w-3 h-3" />
                              {sample.city_name}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 mt-3">
                          {sample.products?.map((p) => (
                            <span
                              key={p.id}
                              className="text-[13px] bg-ferrari-light-soft border border-ferrari-light-hairline text-ferrari-canvas px-3 py-1"
                            >
                              {p.product_name} · <strong>{p.quantity}</strong>
                            </span>
                          ))}
                        </div>

                        {sample.salesperson_remark && (
                          <p className="text-[13px] text-ferrari-muted mt-3 border-l-2 border-ferrari-red pl-3">
                            {sample.salesperson_remark}
                          </p>
                        )}

                        <div className="mt-4">
                          <input
                            type="text"
                            placeholder="Add completion remark (optional)..."
                            value={remark[sample.id] || ''}
                            onChange={(e) =>
                              setRemark((r) => ({ ...r, [sample.id]: e.target.value }))
                            }
                            className="ferrari-input-light-compact w-full max-w-sm"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => markComplete(sample.id)}
                        disabled={completing === sample.id}
                        className="ferrari-btn-primary shrink-0 self-start"
                      >
                        {completing === sample.id ? 'Updating...' : 'Mark Complete'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </Layout>
  )
}
