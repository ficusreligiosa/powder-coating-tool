import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import Layout from '../components/Layout'
import { API } from '../config'
import { FlaskIcon } from '../components/Icons'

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
        <span className="font-mono bg-apple-parchment border border-apple-hairline text-apple-ink px-2.5 py-0.5 rounded-xs text-[13px] font-semibold">
          {sample.party_code || '—'}
        </span>
      )
    }
    if (user.role === 'salesperson') {
      return (
        <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
          {sample.party_name || '—'}
        </span>
      )
    }
    return (
      <div className="flex flex-col gap-1">
        <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
          {sample.party_name || '—'}
        </span>
        {sample.party_code && (
          <span className="text-[12px] font-mono text-apple-ink-48 bg-apple-parchment border border-apple-hairline px-2 py-0.5 rounded-xs w-fit">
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-[34px] font-semibold leading-[1.15] tracking-[-0.374px] text-apple-ink">
              {user.role === 'salesperson' ? 'My Requests.' : 'Samples.'}
            </h1>
            <p className="text-[17px] tracking-[-0.374px] text-apple-ink-48 mt-1">
              {samples.length} {samples.length === 1 ? 'record' : 'records'} found
            </p>
          </div>
          {(user.role === 'admin' || user.role === 'data_entry' || user.role === 'salesperson') && (
            <Link to="/samples/add" className="apple-btn-primary self-start sm:self-auto">
              New Request
            </Link>
          )}
        </div>

        {/* Filter Bar (search-input + configurator-option-chip grammar) */}
        <div className="apple-utility-card p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-white border border-black/[0.08] rounded-full px-4 h-[44px]">
                <label
                  htmlFor="samples-duration"
                  className="text-[12px] tracking-[-0.12px] text-apple-ink-48"
                >
                  Duration
                </label>
                <select
                  id="samples-duration"
                  value={duration}
                  onChange={(e) => {
                    setLoading(true)
                    setDuration(e.target.value)
                  }}
                  className="bg-transparent text-[14px] tracking-[-0.224px] text-apple-ink font-semibold focus:outline-none cursor-pointer pr-1"
                >
                  <option value="">All time</option>
                  <option value="1">Last 1 month</option>
                  <option value="3">Last 3 months</option>
                  <option value="6">Last 6 months</option>
                  <option value="12">Last 12 months</option>
                </select>
              </div>

              {user.role !== 'salesperson' && (
                <div className="flex items-center gap-2 bg-white border border-black/[0.08] rounded-full px-4 h-[44px]">
                  <label
                    htmlFor="samples-location"
                    className="text-[12px] tracking-[-0.12px] text-apple-ink-48"
                  >
                    Location
                  </label>
                  <select
                    id="samples-location"
                    value={location}
                    onChange={(e) => {
                      setLoading(true)
                      setLocation(e.target.value)
                    }}
                    className="bg-transparent text-[14px] tracking-[-0.224px] text-apple-ink font-semibold focus:outline-none cursor-pointer pr-1"
                  >
                    <option value="all">All locations</option>
                    <option value="mbd">Moradabad</option>
                    <option value="rest">Other locations</option>
                  </select>
                </div>
              )}
            </div>

            {/* Configurator-style Status Chips */}
            <div className="flex items-center gap-2 flex-wrap">
              {['all', 'pending', 'completed'].map((s) => {
                const selected = statusFilter === s
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setLoading(true)
                      setStatusFilter(s)
                    }}
                    className={`rounded-full px-4 py-2 text-[14px] tracking-[-0.224px] transition-transform active:scale-95 capitalize ${
                      selected
                        ? 'bg-white text-apple-ink font-semibold border-2 border-apple-focus'
                        : 'bg-white text-apple-ink-80 font-normal border border-apple-hairline hover:border-apple-ink-48'
                    }`}
                  >
                    {s === 'all' ? 'All' : s === 'pending' ? 'Pending' : 'Completed'}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="apple-utility-card overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-[14px] text-apple-ink-48">Loading samples...</p>
            </div>
          ) : samples.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-11 h-11 rounded-full bg-apple-parchment text-apple-ink flex items-center justify-center mb-3">
                <FlaskIcon className="w-5 h-5" />
              </div>
              <p className="text-[17px] font-semibold tracking-[-0.374px] text-apple-ink">
                No samples found.
              </p>
              <p className="text-[14px] tracking-[-0.224px] text-apple-ink-48 mt-1">
                Try adjusting your duration, location, or status filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-apple-hairline bg-apple-pearl">
                    <th className="text-left px-6 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48">
                      Date
                    </th>
                    {user.role !== 'salesperson' && (
                      <th className="text-left px-6 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48">
                        Sales person
                      </th>
                    )}
                    <th className="text-left px-6 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48">
                      {user.role === 'data_entry' ? 'Party code' : 'Party'}
                    </th>
                    <th className="text-left px-6 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48">
                      City
                    </th>
                    <th className="text-left px-6 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48">
                      Products
                    </th>
                    <th className="text-left px-6 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-apple-divider-soft">
                  {samples.map((sample) => (
                    <tr
                      key={sample.id}
                      className="hover:bg-apple-parchment/60 transition-colors"
                    >
                      <td className="px-6 py-4 text-[14px] tracking-[-0.224px] text-apple-ink-48 whitespace-nowrap align-top">
                        {new Date(sample.order_received_date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      {user.role !== 'salesperson' && (
                        <td className="px-6 py-4 align-top">
                          <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
                            {sample.sales_person_name || '—'}
                          </span>
                        </td>
                      )}

                      <td className="px-6 py-4 align-top">{renderParty(sample)}</td>

                      <td className="px-6 py-4 align-top">
                        <span className="text-[14px] tracking-[-0.224px] text-apple-ink-80">
                          {sample.city_name || '—'}
                        </span>
                      </td>

                      <td className="px-6 py-4 align-top">
                        <div className="space-y-2.5">
                          {sample.products?.map((p, idx) => (
                            <div key={p.id} className="flex items-start gap-2.5">
                              <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-apple-parchment text-apple-ink text-[11px] font-semibold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <div className="flex flex-col gap-1">
                                <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink leading-snug">
                                  {p.product_name}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[12px] bg-apple-parchment text-apple-ink px-2.5 py-0.5 rounded-full">
                                    {p.quantity}
                                  </span>
                                  {p.matched_with && (
                                    <span className="text-[12px] text-apple-ink-48 italic">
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
                          className={`inline-flex items-center px-3 py-1 rounded-full text-[12px] ${
                            sample.status === 'completed'
                              ? 'bg-[#eef8f0] text-[#1a7431]'
                              : 'bg-apple-parchment text-apple-ink-80 border border-apple-hairline'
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
