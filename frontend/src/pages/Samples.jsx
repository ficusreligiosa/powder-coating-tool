import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import Layout from '../components/Layout'
import { API } from '../config'
import { PlusCircleIcon, FlaskIcon } from '../components/Icons'

export default function Samples() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const [samples, setSamples] = useState([])
  const [loading, setLoading] = useState(true)
  const [duration, setDuration] = useState('')
  const [location, setLocation] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    let active = true
    const loadSamples = async () => {
      try {
        const token = localStorage.getItem('token')
        const headers = { Authorization: `Bearer ${token}` }

        let url = `${API}/samples?`
        if (duration) url += `duration=${duration}&`
        if (location !== 'all') url += `location=${location}&`
        if (statusFilter !== 'all') url += `status=${statusFilter}`
        const res = await axios.get(url, { headers })
        if (active) setSamples(res.data)
      } catch (err) {
        console.error(err)
      } finally {
        if (active) setLoading(false)
      }
    }
    loadSamples()
    return () => {
      active = false
    }
  }, [duration, location, statusFilter])

  const renderParty = (sample) => {
    if (user.role === 'data_entry') {
      return (
        <span className="font-mono bg-surface-soft border border-hairline-soft text-ink px-2.5 py-1 rounded-md text-[13px] font-medium">
          {sample.party_code || '—'}
        </span>
      )
    }
    if (user.role === 'salesperson') {
      return (
        <span className="text-sm font-medium text-ink">
          {sample.party_name || '—'}
        </span>
      )
    }
    return (
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-ink">
          {sample.party_name || '—'}
        </span>
        {sample.party_code && (
          <span className="text-xs font-mono text-muted bg-surface-soft border border-hairline-soft px-2 py-0.5 rounded w-fit">
            {sample.party_code}
          </span>
        )}
      </div>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink">
              {user.role === 'salesperson' ? 'My Requests' : 'Samples'}
            </h1>
            <p className="text-sm text-muted mt-1">
              {samples.length} {samples.length === 1 ? 'record' : 'records'} found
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

        {/* Pill Filter Bar */}
        <div className="bg-white border border-hairline rounded-card lg:rounded-full shadow-float px-5 py-3 lg:py-2">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-0">
            <div className="flex flex-col lg:px-4 lg:border-r lg:border-hairline">
              <label htmlFor="samples-duration" className="text-[11px] font-semibold text-ink">
                Duration
              </label>
              <select
                id="samples-duration"
                value={duration}
                onChange={(e) => {
                  setLoading(true)
                  setDuration(e.target.value)
                }}
                className="bg-transparent text-sm text-muted font-normal focus:outline-none cursor-pointer py-0.5 pr-4"
              >
                <option value="">All time</option>
                <option value="1">Last 1 month</option>
                <option value="3">Last 3 months</option>
                <option value="6">Last 6 months</option>
                <option value="12">Last 12 months</option>
              </select>
            </div>

            {user.role !== 'salesperson' && (
              <div className="flex flex-col lg:px-5 lg:border-r lg:border-hairline">
                <label htmlFor="samples-location" className="text-[11px] font-semibold text-ink">
                  Location
                </label>
                <select
                  id="samples-location"
                  value={location}
                  onChange={(e) => {
                    setLoading(true)
                    setLocation(e.target.value)
                  }}
                  className="bg-transparent text-sm text-muted font-normal focus:outline-none cursor-pointer py-0.5 pr-4"
                >
                  <option value="all">All locations</option>
                  <option value="mbd">Moradabad</option>
                  <option value="rest">Other locations</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-between lg:justify-start gap-3 lg:pl-5 flex-1">
              <span className="text-[11px] font-semibold text-ink hidden sm:inline">
                Status
              </span>
              <div className="inline-flex items-center gap-1 bg-surface-soft p-1 rounded-full">
                {['all', 'pending', 'completed'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setLoading(true)
                      setStatusFilter(s)
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors capitalize ${
                      statusFilter === s
                        ? 'bg-ink text-white'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {s === 'all' ? 'All' : s === 'pending' ? 'Pending' : 'Completed'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="ds-card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-muted text-sm">Loading samples...</p>
            </div>
          ) : samples.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-11 h-11 rounded-full bg-surface-strong text-ink flex items-center justify-center mb-3">
                <FlaskIcon className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-ink">No samples found</p>
              <p className="text-sm text-muted mt-1">
                Try adjusting the duration, location, or status filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-hairline bg-surface-soft">
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-muted">
                      Date
                    </th>
                    {user.role !== 'salesperson' && (
                      <th className="text-left px-6 py-3.5 text-xs font-semibold text-muted">
                        Sales person
                      </th>
                    )}
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-muted">
                      {user.role === 'data_entry' ? 'Party code' : 'Party'}
                    </th>
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-muted">
                      City
                    </th>
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-muted">
                      Products
                    </th>
                    <th className="text-left px-6 py-3.5 text-xs font-semibold text-muted">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline-soft">
                  {samples.map((sample) => (
                    <tr
                      key={sample.id}
                      className="hover:bg-surface-soft/70 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm text-muted whitespace-nowrap align-top">
                        {new Date(sample.order_received_date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      {user.role !== 'salesperson' && (
                        <td className="px-6 py-4 align-top">
                          <span className="text-sm font-medium text-ink">
                            {sample.sales_person_name || '—'}
                          </span>
                        </td>
                      )}

                      <td className="px-6 py-4 align-top">{renderParty(sample)}</td>

                      <td className="px-6 py-4 align-top">
                        <span className="text-sm text-body">
                          {sample.city_name || '—'}
                        </span>
                      </td>

                      <td className="px-6 py-4 align-top">
                        <div className="space-y-2.5">
                          {sample.products?.map((p, idx) => (
                            <div key={p.id} className="flex items-start gap-2.5">
                              <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-surface-strong text-ink text-[11px] font-semibold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <div className="flex flex-col gap-1">
                                <span className="text-sm font-medium text-ink leading-snug">
                                  {p.product_name}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs bg-surface-soft text-ink border border-hairline-soft px-2 py-0.5 rounded-md font-medium">
                                    {p.quantity}
                                  </span>
                                  {p.matched_with && (
                                    <span className="text-xs text-muted italic">
                                      {p.matched_with}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="px-6 py-4 align-top">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                            sample.status === 'completed'
                              ? 'bg-[#f4fbf4] text-[#008a05] border-[#b7e1b9]'
                              : 'bg-[#fef8eb] text-[#9a5b00] border-[#f5d896]'
                          }`}
                        >
                          {sample.status === 'completed' ? 'Completed' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
