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
        <span className="font-mono bg-ferrari-light-soft border border-ferrari-light-hairline text-ferrari-canvas px-2.5 py-0.5 rounded-[2px] text-[12px] font-semibold">
          {sample.party_code || '—'}
        </span>
      )
    }
    if (user.role === 'salesperson') {
      return (
        <span className="text-[14px] font-bold text-ferrari-canvas">
          {sample.party_name || '—'}
        </span>
      )
    }
    return (
      <div className="flex flex-col gap-1">
        <span className="text-[14px] font-bold text-ferrari-canvas">
          {sample.party_name || '—'}
        </span>
        {sample.party_code && (
          <span className="text-[11px] font-mono text-ferrari-muted bg-ferrari-light-soft border border-ferrari-light-hairline px-2 py-0.5 rounded-[2px] w-fit">
            {sample.party_code}
          </span>
        )}
      </div>
    )
  }

  return (
    <Layout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-ferrari-elevated">
          <div>
            <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-2">
              Archive &amp; Status
            </p>
            <h1 className="text-[36px] font-medium leading-[1.2] tracking-[-0.36px] text-white">
              {user.role === 'salesperson' ? 'My Requests' : 'Samples'}
            </h1>
            <p className="text-[14px] text-ferrari-body mt-1">
              {samples.length} {samples.length === 1 ? 'record' : 'records'} found
            </p>
          </div>
          {(user.role === 'admin' || user.role === 'data_entry' || user.role === 'salesperson') && (
            <Link to="/samples/add" className="ferrari-btn-primary self-start sm:self-auto">
              New Request
            </Link>
          )}
        </div>

        {/* Dark Elevated Filter Bar */}
        <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label
                  htmlFor="samples-duration"
                  className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2"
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
                  className="bg-ferrari-canvas border border-ferrari-elevated rounded-[4px] px-4 h-11 text-[14px] text-white focus:outline-none focus:border-white"
                >
                  <option value="">All Time</option>
                  <option value="1">Last 1 Month</option>
                  <option value="3">Last 3 Months</option>
                  <option value="6">Last 6 Months</option>
                  <option value="12">Last 12 Months</option>
                </select>
              </div>

              {user.role !== 'salesperson' && (
                <div>
                  <label
                    htmlFor="samples-location"
                    className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2"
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
                    className="bg-ferrari-canvas border border-ferrari-elevated rounded-[4px] px-4 h-11 text-[14px] text-white focus:outline-none focus:border-white"
                  >
                    <option value="all">All Locations</option>
                    <option value="mbd">Moradabad</option>
                    <option value="rest">Other Locations</option>
                  </select>
                </div>
              )}
            </div>

            <div>
              <span className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                Status
              </span>
              <div className="inline-flex border border-ferrari-elevated bg-ferrari-canvas">
                {['all', 'pending', 'completed'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setLoading(true)
                      setStatusFilter(s)
                    }}
                    className={`px-5 h-11 text-[12px] font-bold tracking-[1.4px] uppercase transition-colors ${
                      statusFilter === s
                        ? 'bg-ferrari-red text-white'
                        : 'text-ferrari-body hover:text-white'
                    }`}
                  >
                    {s === 'all' ? 'All' : s === 'pending' ? 'Pending' : 'Completed'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* White Editorial Listing Table */}
        <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-[14px] text-ferrari-muted uppercase tracking-[1.1px] font-semibold">
                Loading samples...
              </p>
            </div>
          ) : samples.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
              <FlaskIcon className="w-6 h-6 text-ferrari-muted mb-3" />
              <p className="text-[18px] font-bold text-ferrari-canvas">No samples found</p>
              <p className="text-[14px] text-ferrari-muted mt-1">
                Adjust duration, location, or status filters to view records.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-ferrari-light-hairline bg-ferrari-light-soft">
                    <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
                      Date
                    </th>
                    {user.role !== 'salesperson' && (
                      <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
                        Sales Person
                      </th>
                    )}
                    <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
                      {user.role === 'data_entry' ? 'Party Code' : 'Party'}
                    </th>
                    <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
                      City
                    </th>
                    <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
                      Products
                    </th>
                    <th className="text-left px-6 py-4 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ferrari-light-strong">
                  {samples.map((sample) => (
                    <tr
                      key={sample.id}
                      className="hover:bg-ferrari-light-soft/70 transition-colors"
                    >
                      <td className="px-6 py-4 text-[13px] text-ferrari-muted whitespace-nowrap align-top">
                        {new Date(sample.order_received_date).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      {user.role !== 'salesperson' && (
                        <td className="px-6 py-4 align-top">
                          <span className="text-[14px] font-bold text-ferrari-canvas">
                            {sample.sales_person_name || '—'}
                          </span>
                        </td>
                      )}

                      <td className="px-6 py-4 align-top">{renderParty(sample)}</td>

                      <td className="px-6 py-4 align-top">
                        <span className="text-[14px] text-ferrari-canvas">
                          {sample.city_name || '—'}
                        </span>
                      </td>

                      <td className="px-6 py-4 align-top">
                        <div className="space-y-2.5">
                          {sample.products?.map((p, idx) => (
                            <div key={p.id} className="flex items-start gap-2.5">
                              <span className="mt-0.5 shrink-0 w-5 h-5 bg-ferrari-canvas text-white text-[11px] font-semibold flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <div className="flex flex-col gap-1">
                                <span className="text-[14px] font-bold text-ferrari-canvas leading-snug">
                                  {p.product_name}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[12px] bg-ferrari-light-soft border border-ferrari-light-hairline text-ferrari-canvas px-2 py-0.5 font-medium">
                                    {p.quantity}
                                  </span>
                                  {p.matched_with && (
                                    <span className="text-[12px] text-ferrari-muted italic">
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
                          className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold tracking-[1.1px] uppercase ${
                            sample.status === 'completed'
                              ? 'bg-ferrari-success text-white'
                              : 'bg-ferrari-red text-white'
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
