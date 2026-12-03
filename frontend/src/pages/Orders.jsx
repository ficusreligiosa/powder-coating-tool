import { Fragment, useState, useEffect, useMemo, useRef, useCallback } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { API } from '../config'
import {
  CheckIcon,
  CloseIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PackageIcon,
} from '../components/Icons'

const SHUSHIL_ID = 2
const MUKESH_ID = 3

function parseQuantityToKg(raw) {
  if (!raw && raw !== 0) return null
  const str = String(raw).trim().toLowerCase()

  if (/^\d+(\.\d+)?$/.test(str)) return parseFloat(str)

  const multiMatch = str.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(kg|gm|g)?$/)
  if (multiMatch) {
    const count = parseFloat(multiMatch[1])
    const qty = parseFloat(multiMatch[2])
    const unit = multiMatch[3] || 'g'
    const kg = unit === 'kg' ? qty : qty / 1000
    return parseFloat((count * kg).toFixed(3))
  }

  const singleMatch = str.match(/^(\d+(?:\.\d+)?)\s*(kg|gm|g)$/)
  if (singleMatch) {
    const qty = parseFloat(singleMatch[1])
    const unit = singleMatch[2]
    return unit === 'kg' ? qty : parseFloat((qty / 1000).toFixed(3))
  }

  return null
}

export default function Orders() {
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const [samples, setSamples] = useState([])
  const [loading, setLoading] = useState(true)
  const [duration, setDuration] = useState('3')
  const [entryBy, setEntryBy] = useState('all')
  const [location, setLocation] = useState('all')
  const [saving, setSaving] = useState({})
  const [savedIds, setSavedIds] = useState(new Set())
  const [orderEdits, setOrderEdits] = useState({})
  const [dirtyIds, setDirtyIds] = useState(new Set())
  const [qtyRaw, setQtyRaw] = useState({})
  const [selectedGroupIndex, setSelectedGroupIndex] = useState(null)
  const [bulkSaving, setBulkSaving] = useState(false)

  const productRefs = useRef({})

  const renderPartyInline = (partyName, partyCode) => {
    if (user.role === 'data_entry') {
      return (
        <span className="font-mono bg-surface-soft border border-hairline-soft text-ink px-2.5 py-0.5 rounded-md text-xs font-medium">
          {partyCode || partyName || '—'}
        </span>
      )
    }
    if (user.role === 'salesperson') {
      return (
        <span className="text-sm font-semibold text-ink">
          {partyName || '—'}
        </span>
      )
    }
    return (
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-ink">{partyName || '—'}</span>
        {partyCode && (
          <span className="text-xs font-mono text-muted bg-surface-soft border border-hairline-soft px-2 py-0.5 rounded w-fit">
            {partyCode}
          </span>
        )}
      </div>
    )
  }

  const getGroupKey = useCallback(
    (sample) => {
      if (user.role === 'data_entry') {
        return sample.party_code || sample.party_name || sample.party_name_direct || 'Unknown'
      }
      return sample.party_name || sample.party_name_direct || sample.party_code || 'Unknown'
    },
    [user.role]
  )

  const fetchSamples = useCallback(async () => {
    setLoading(true)
    const headers = { Authorization: `Bearer ${token}` }
    try {
      let url = `${API}/samples/?duration=${duration}`
      if (entryBy === 'shushil') url += `&created_by=${SHUSHIL_ID}`
      else if (entryBy === 'mukesh') url += `&created_by=${MUKESH_ID}`
      if (entryBy === 'shushil' && location !== 'all') url += `&location=${location}`

      const res = await axios.get(url, { headers })
      const data = res.data
      const edits = {}
      const rawQty = {}

      data.forEach((sample) => {
        sample.products?.forEach((p) => {
          edits[p.id] = {
            order_yes_no: p.order_detail?.order_yes_no ?? null,
            quantity_kg: p.order_detail?.quantity_kg ?? '',
            notes: p.order_detail?.notes ?? '',
          }
          rawQty[p.id] =
            p.order_detail?.quantity_kg != null ? String(p.order_detail.quantity_kg) : ''
        })
      })

      setOrderEdits(edits)
      setQtyRaw(rawQty)
      setDirtyIds(new Set())
      setSamples(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [duration, entryBy, location, token])

  useEffect(() => {
    let active = true
    const headers = { Authorization: `Bearer ${token}` }
    const loadSamples = async () => {
      try {
        let url = `${API}/samples/?duration=${duration}`
        if (entryBy === 'shushil') url += `&created_by=${SHUSHIL_ID}`
        else if (entryBy === 'mukesh') url += `&created_by=${MUKESH_ID}`
        if (entryBy === 'shushil' && location !== 'all') url += `&location=${location}`

        const res = await axios.get(url, { headers })
        if (!active) return
        const data = res.data
        const edits = {}
        const rawQty = {}

        data.forEach((sample) => {
          sample.products?.forEach((p) => {
            edits[p.id] = {
              order_yes_no: p.order_detail?.order_yes_no ?? null,
              quantity_kg: p.order_detail?.quantity_kg ?? '',
              notes: p.order_detail?.notes ?? '',
            }
            rawQty[p.id] =
              p.order_detail?.quantity_kg != null ? String(p.order_detail.quantity_kg) : ''
          })
        })

        setOrderEdits(edits)
        setQtyRaw(rawQty)
        setDirtyIds(new Set())
        setSamples(data)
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
  }, [duration, entryBy, location, token])

  const handleEdit = (productId, field, value) => {
    setOrderEdits((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        [field]: value,
        ...(field === 'order_yes_no' && !value ? { quantity_kg: 0 } : {}),
      },
    }))
    setDirtyIds((prev) => new Set([...prev, productId]))
    setSavedIds((prev) => {
      const n = new Set(prev)
      n.delete(productId)
      return n
    })
  }

  const handleQtyInput = (productId, raw) => {
    setQtyRaw((prev) => ({ ...prev, [productId]: raw }))
    const parsed = parseQuantityToKg(raw)
    if (parsed !== null) {
      handleEdit(productId, 'quantity_kg', parsed)
    }
  }

  const saveOrder = async (productId) => {
    setSaving((prev) => ({ ...prev, [productId]: true }))
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const detail = orderEdits[productId] || {}
      await axios.put(
        `${API}/orders/${productId}`,
        {
          order_yes_no: detail.order_yes_no ?? false,
          quantity_kg: detail.quantity_kg || 0,
          notes: detail.notes || '',
        },
        { headers }
      )
      setSavedIds((prev) => new Set([...prev, productId]))
      setDirtyIds((prev) => {
        const n = new Set(prev)
        n.delete(productId)
        return n
      })
      setTimeout(
        () =>
          setSavedIds((prev) => {
            const n = new Set(prev)
            n.delete(productId)
            return n
          }),
        2500
      )
    } catch (err) {
      console.error(err)
    } finally {
      setSaving((prev) => ({ ...prev, [productId]: false }))
    }
  }

  const bulkSaveGroup = async (group) => {
    setBulkSaving(true)
    try {
      const saveable = group.rows.filter(
        (r) => orderEdits[r.productId]?.order_yes_no !== null
      )
      await Promise.all(saveable.map((row) => saveOrder(row.productId)))
      fetchSamples()
    } finally {
      setBulkSaving(false)
    }
  }

  const allRows = useMemo(() => {
    const rows = []
    samples.forEach((sample) => {
      sample.products?.forEach((p) => {
        const edit = orderEdits[p.id] || {}
        rows.push({
          productId: p.id,
          groupKey: getGroupKey(sample),
          partyName: sample.party_name || sample.party_name_direct || '—',
          partyCode: sample.party_code || null,
          salesPerson: sample.sales_person_name,
          date: sample.order_received_date,
          city: sample.city_name,
          createdBy: sample.created_by,
          productName: p.product_name,
          quantity: p.quantity,
          matchedWith: p.matched_with,
          orderYesNo: edit.order_yes_no ?? p.order_detail?.order_yes_no ?? null,
          quantityKg:
            edit.quantity_kg !== '' ? edit.quantity_kg : (p.order_detail?.quantity_kg ?? ''),
          notes: edit.notes ?? p.order_detail?.notes ?? '',
        })
      })
    })
    return rows
  }, [samples, orderEdits, getGroupKey])

  const partyGroups = useMemo(() => {
    const map = {}
    allRows.forEach((row) => {
      if (!map[row.groupKey]) {
        map[row.groupKey] = {
          groupKey: row.groupKey,
          partyName: row.partyName,
          partyCode: row.partyCode,
          rows: [],
        }
      }
      map[row.groupKey].rows.push(row)
    })
    return Object.values(map)
      .map((g) => {
        const totalSamples = g.rows.length
        const orderedRows = g.rows.filter((r) => r.orderYesNo === true)
        const totalOrderQty = orderedRows.reduce(
          (s, r) => s + (parseFloat(r.quantityKg) || 0),
          0
        )
        const estimatedQtyPerSample =
          totalSamples > 0 ? (totalOrderQty / totalSamples).toFixed(1) : '0'
        const conversionPct =
          totalSamples > 0 ? ((orderedRows.length / totalSamples) * 100).toFixed(1) : '0'
        const hasDirty = g.rows.some((r) => dirtyIds.has(r.productId))
        return {
          ...g,
          totalSamples,
          totalOrderQty,
          estimatedQtyPerSample,
          conversionPct,
          orderedCount: orderedRows.length,
          hasDirty,
        }
      })
      .sort((a, b) => a.groupKey.localeCompare(b.groupKey))
  }, [allRows, dirtyIds])

  const totalSamples = allRows.length
  const totalOrders = allRows.filter((r) => r.orderYesNo === true).length
  const totalQty = allRows
    .filter((r) => r.orderYesNo === true)
    .reduce((s, r) => s + (parseFloat(r.quantityKg) || 0), 0)
  const overallConversion =
    totalSamples > 0 ? ((totalOrders / totalSamples) * 100).toFixed(1) : '0'

  const selectedGroup = selectedGroupIndex !== null ? partyGroups[selectedGroupIndex] : null

  const goPrev = useCallback(
    () => setSelectedGroupIndex((i) => Math.max(0, i - 1)),
    []
  )
  const goNext = useCallback(
    () => setSelectedGroupIndex((i) => Math.min(partyGroups.length - 1, i + 1)),
    [partyGroups.length]
  )

  const modalStats = useMemo(() => {
    if (!selectedGroup) return null
    const orderedRows = selectedGroup.rows.filter(
      (r) => (orderEdits[r.productId]?.order_yes_no ?? r.orderYesNo) === true
    )
    const totalOrderQty = orderedRows.reduce((s, r) => {
      return s + (parseFloat(orderEdits[r.productId]?.quantity_kg) || 0)
    }, 0)
    const orderedCount = orderedRows.length
    const conversionPct =
      selectedGroup.totalSamples > 0
        ? ((orderedCount / selectedGroup.totalSamples) * 100).toFixed(1)
        : '0'
    const hasUnsaved = selectedGroup.rows.some((r) => dirtyIds.has(r.productId))
    const anyDecided = selectedGroup.rows.some(
      (r) => (orderEdits[r.productId]?.order_yes_no ?? r.orderYesNo) !== null
    )
    return { totalOrderQty, orderedCount, conversionPct, hasUnsaved, anyDecided }
  }, [selectedGroup, orderEdits, dirtyIds])

  useEffect(() => {
    if (selectedGroupIndex === null) return
    const handler = (e) => {
      if (e.key === 'Escape') setSelectedGroupIndex(null)
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [selectedGroupIndex, goPrev, goNext])

  const scrollToProduct = (productId) => {
    productRefs.current[productId]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink">
            Orders
          </h1>
          <p className="text-sm text-muted mt-1">
            Track sample conversions and record order quantities by party.
          </p>
        </div>

        {/* Filters + Summary Bar */}
        <div className="ds-card p-4 sm:p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div>
                <label
                  htmlFor="orders-duration"
                  className="text-[11px] font-semibold text-muted block mb-1"
                >
                  Duration
                </label>
                <select
                  id="orders-duration"
                  value={duration}
                  onChange={(e) => {
                    setLoading(true)
                    setDuration(e.target.value)
                  }}
                  className="ds-input-compact bg-white pr-7"
                >
                  <option value="1">Last 1 month</option>
                  <option value="3">Last 3 months</option>
                  <option value="6">Last 6 months</option>
                  <option value="12">Last 12 months</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="orders-entryby"
                  className="text-[11px] font-semibold text-muted block mb-1"
                >
                  Entry by
                </label>
                <select
                  id="orders-entryby"
                  value={entryBy}
                  onChange={(e) => {
                    const val = e.target.value
                    setLoading(true)
                    setEntryBy(val)
                    if (val !== 'shushil') setLocation('all')
                  }}
                  className="ds-input-compact bg-white pr-7"
                >
                  <option value="all">All</option>
                  <option value="shushil">Shushil Kumar</option>
                  <option value="mukesh">Mukesh Shukla</option>
                </select>
              </div>

              {entryBy === 'shushil' && (
                <div>
                  <label
                    htmlFor="orders-location"
                    className="text-[11px] font-semibold text-muted block mb-1"
                  >
                    Location
                  </label>
                  <select
                    id="orders-location"
                    value={location}
                    onChange={(e) => {
                      setLoading(true)
                      setLocation(e.target.value)
                    }}
                    className="ds-input-compact bg-white pr-7"
                  >
                    <option value="all">All locations</option>
                    <option value="mbd">Moradabad</option>
                    <option value="rest">Other locations</option>
                  </select>
                </div>
              )}
            </div>

            {!loading && (
              <div className="flex items-center gap-3 flex-wrap">
                <div className="px-4 py-2 rounded-lg border border-hairline bg-surface-soft text-center min-w-[92px]">
                  <p className="text-[11px] text-muted font-medium">Samples</p>
                  <p className="text-lg font-semibold text-ink tabular-nums">{totalSamples}</p>
                </div>
                <div className="px-4 py-2 rounded-lg border border-hairline bg-surface-soft text-center min-w-[92px]">
                  <p className="text-[11px] text-muted font-medium">Orders</p>
                  <p className="text-lg font-semibold text-[#008a05] tabular-nums">{totalOrders}</p>
                </div>
                <div className="px-4 py-2 rounded-lg border border-hairline bg-surface-soft text-center min-w-[92px]">
                  <p className="text-[11px] text-muted font-medium">Total qty</p>
                  <p className="text-lg font-semibold text-ink tabular-nums">
                    {totalQty > 0 ? `${totalQty} kg` : '—'}
                  </p>
                </div>
                <div className="px-4 py-2 rounded-lg border border-hairline bg-surface-soft text-center min-w-[92px]">
                  <p className="text-[11px] text-muted font-medium">Conversion</p>
                  <p
                    className={`text-lg font-semibold tabular-nums ${
                      parseFloat(overallConversion) >= 50 ? 'text-[#008a05]' : 'text-error'
                    }`}
                  >
                    {overallConversion}%
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Table */}
        {loading ? (
          <div className="ds-card flex items-center justify-center py-20">
            <p className="text-muted text-sm">Loading samples...</p>
          </div>
        ) : allRows.length === 0 ? (
          <div className="ds-card flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-11 h-11 rounded-full bg-surface-strong text-ink flex items-center justify-center mb-3">
              <PackageIcon className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-ink">No samples found</p>
            <p className="text-sm text-muted mt-1">
              Try changing the duration or entry filters above.
            </p>
          </div>
        ) : (
          <div className="ds-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-surface-soft border-b border-hairline">
                    <th className="w-3 px-3 py-3.5" />
                    <th className="text-left px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Sales person
                    </th>
                    <th className="text-left px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      City
                    </th>
                    <th className="text-left px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Date
                    </th>
                    <th className="text-left px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Product
                    </th>
                    <th className="text-left px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Sample qty
                    </th>
                    <th className="text-center px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Order?
                    </th>
                    <th className="text-left px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Order qty
                    </th>
                    <th className="text-left px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Remark
                    </th>
                    <th className="text-center px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap border-l border-hairline">
                      Total qty
                    </th>
                    <th className="text-center px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap border-l border-hairline-soft">
                      Est. qty / sample
                    </th>
                    <th className="text-center px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap border-l border-hairline-soft">
                      Conversion
                    </th>
                    <th className="text-center px-4 py-3.5 text-xs font-semibold text-muted whitespace-nowrap">
                      Save
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {partyGroups.map((group, gi) => (
                    <Fragment key={group.groupKey}>
                      {/* Clickable Party Group Header */}
                      <tr
                        onClick={() => setSelectedGroupIndex(gi)}
                        className="bg-surface-soft border-t border-b border-hairline cursor-pointer hover:bg-surface-strong transition-colors group"
                      >
                        <td colSpan={13} className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            {user.role === 'data_entry' ? (
                              <span className="font-mono bg-white border border-hairline text-ink px-2.5 py-0.5 rounded-md text-xs font-semibold">
                                {group.partyCode || group.partyName}
                              </span>
                            ) : user.role === 'salesperson' ? (
                              <span className="text-sm font-semibold text-ink">
                                {group.partyName}
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-ink">
                                  {group.partyName}
                                </span>
                                {group.partyCode && (
                                  <span className="font-mono text-xs bg-white border border-hairline text-muted px-2 py-0.5 rounded-md">
                                    {group.partyCode}
                                  </span>
                                )}
                              </div>
                            )}
                            <span className="text-xs text-muted">
                              {group.totalSamples} {group.totalSamples === 1 ? 'sample' : 'samples'}
                            </span>
                            {group.hasDirty && (
                              <span className="text-[11px] font-medium text-[#9a5b00] bg-[#fef8eb] border border-[#f5d896] px-2 py-0.5 rounded-full">
                                Unsaved
                              </span>
                            )}
                            <span className="text-xs font-medium text-ink underline opacity-0 group-hover:opacity-100 transition-opacity ml-auto">
                              Open party view
                            </span>
                          </div>
                        </td>
                      </tr>

                      {/* Product Rows */}
                      {group.rows.map((row, ri) => {
                        const isLast = ri === group.rows.length - 1
                        const edit = orderEdits[row.productId] || {}
                        const isSaved = savedIds.has(row.productId)
                        const isSaving = saving[row.productId]
                        const isDirty = dirtyIds.has(row.productId)

                        return (
                          <tr
                            key={row.productId}
                            className={`border-b border-hairline-soft transition-colors ${
                              isDirty ? 'bg-[#fef8eb]/50' : 'hover:bg-surface-soft/60'
                            }`}
                          >
                            <td className="px-3 py-3.5 border-r border-hairline-soft" />
                            <td className="px-4 py-3.5 text-sm font-medium text-ink whitespace-nowrap">
                              {row.salesPerson || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-body whitespace-nowrap">
                              {row.city || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-sm text-muted whitespace-nowrap">
                              {new Date(row.date).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-sm font-medium text-ink">{row.productName}</p>
                              {row.matchedWith && (
                                <p className="text-xs text-muted mt-0.5 italic">
                                  {row.matchedWith}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="min-w-[110px]">
                                <input
                                  type="text"
                                  value={row.quantity || ''}
                                  readOnly
                                  className="w-full px-3 py-1.5 bg-surface-soft border border-hairline-soft rounded-lg text-sm font-medium text-ink outline-none"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleEdit(row.productId, 'order_yes_no', true)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                    edit.order_yes_no === true
                                      ? 'bg-[#008a05] text-white'
                                      : 'bg-surface-soft border border-hairline text-muted hover:text-ink'
                                  }`}
                                >
                                  Yes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(row.productId, 'order_yes_no', false)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                    edit.order_yes_no === false
                                      ? 'bg-error text-white'
                                      : 'bg-surface-soft border border-hairline text-muted hover:text-ink'
                                  }`}
                                >
                                  No
                                </button>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              {edit.order_yes_no === true ? (
                                <div>
                                  <input
                                    type="text"
                                    value={qtyRaw[row.productId] ?? ''}
                                    onChange={(e) => handleQtyInput(row.productId, e.target.value)}
                                    className="ds-input-compact w-28 font-medium"
                                    placeholder="e.g. 2x500gm"
                                  />
                                  {qtyRaw[row.productId] &&
                                    parseQuantityToKg(qtyRaw[row.productId]) !== null &&
                                    !/^\d+(\.\d+)?$/.test(String(qtyRaw[row.productId]).trim()) && (
                                      <p className="text-xs text-muted mt-0.5 font-medium">
                                        = {parseQuantityToKg(qtyRaw[row.productId])} kg
                                      </p>
                                    )}
                                </div>
                              ) : (
                                <span className="text-sm text-muted-soft">
                                  {edit.order_yes_no === false ? '0 kg' : '—'}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <input
                                type="text"
                                value={edit.notes || ''}
                                onChange={(e) => handleEdit(row.productId, 'notes', e.target.value)}
                                className="ds-input-compact w-36 text-xs"
                                placeholder="Add remark..."
                              />
                            </td>

                            {isLast ? (
                              <>
                                <td className="px-4 py-3.5 text-center border-l border-hairline bg-surface-soft/50">
                                  <span className="text-sm font-semibold text-ink tabular-nums">
                                    {group.totalOrderQty > 0 ? `${group.totalOrderQty} kg` : '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-center border-l border-hairline-soft bg-surface-soft/50">
                                  <span className="text-sm font-semibold text-ink tabular-nums">
                                    {group.totalOrderQty > 0
                                      ? `${group.estimatedQtyPerSample} kg`
                                      : '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-center border-l border-hairline-soft bg-surface-soft/50">
                                  <div className="flex flex-col items-center gap-0.5">
                                    <span
                                      className={`text-sm font-semibold tabular-nums ${
                                        parseFloat(group.conversionPct) === 100
                                          ? 'text-[#008a05]'
                                          : parseFloat(group.conversionPct) >= 50
                                            ? 'text-[#9a5b00]'
                                            : group.rows.some((r) => r.orderYesNo !== null)
                                              ? 'text-error'
                                              : 'text-muted-soft'
                                      }`}
                                    >
                                      {group.rows.some((r) => r.orderYesNo !== null)
                                        ? `${group.conversionPct}%`
                                        : '—'}
                                    </span>
                                    <span className="text-xs text-muted">
                                      {group.orderedCount}/{group.totalSamples}
                                    </span>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="border-l border-hairline bg-surface-soft/50" />
                                <td className="border-l border-hairline-soft bg-surface-soft/50" />
                                <td className="border-l border-hairline-soft bg-surface-soft/50" />
                              </>
                            )}

                            <td className="px-4 py-3.5 text-center">
                              {isSaved ? (
                                <span className="inline-flex items-center justify-center text-[#008a05]">
                                  <CheckIcon className="w-4 h-4" />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => saveOrder(row.productId)}
                                  disabled={isSaving || edit.order_yes_no === null}
                                  className="px-3.5 py-1.5 rounded-lg bg-rausch hover:bg-rausch-active disabled:bg-rausch-disabled text-white text-xs font-medium transition-colors"
                                >
                                  {isSaving ? '...' : 'Save'}
                                </button>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Party Detail Modal */}
        {selectedGroup && modalStats && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-2 sm:p-4"
            onClick={(e) => e.target === e.currentTarget && setSelectedGroupIndex(null)}
          >
            <div className="bg-white w-full max-w-5xl h-[94vh] rounded-modal border border-hairline shadow-float flex flex-col overflow-hidden">
              {/* Modal Header */}
              <div className="px-5 sm:px-7 py-4 border-b border-hairline bg-white shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {user.role === 'data_entry' ? (
                        <h2 className="text-lg sm:text-[20px] font-semibold font-mono text-ink truncate">
                          {selectedGroup.partyCode || selectedGroup.partyName}
                        </h2>
                      ) : user.role === 'salesperson' ? (
                        <h2 className="text-lg sm:text-[20px] font-semibold text-ink truncate">
                          {selectedGroup.partyName}
                        </h2>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg sm:text-[20px] font-semibold text-ink truncate">
                            {selectedGroup.partyName}
                          </h2>
                          {selectedGroup.partyCode && (
                            <span className="font-mono text-xs bg-surface-soft border border-hairline-soft text-muted px-2.5 py-0.5 rounded-md shrink-0">
                              {selectedGroup.partyCode}
                            </span>
                          )}
                        </div>
                      )}
                      <span className="text-xs font-medium bg-surface-strong text-ink px-2.5 py-0.5 rounded-full shrink-0">
                        {selectedGroupIndex + 1} / {partyGroups.length}
                      </span>
                      {modalStats.hasUnsaved && (
                        <span className="text-xs font-medium text-[#9a5b00] bg-[#fef8eb] border border-[#f5d896] px-2.5 py-0.5 rounded-full shrink-0">
                          Unsaved changes
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1.5 flex-wrap text-xs text-muted">
                      <span>{selectedGroup.totalSamples} samples</span>
                      <span className="font-medium text-ink">
                        {modalStats.totalOrderQty > 0
                          ? `${modalStats.totalOrderQty} kg`
                          : 'No orders yet'}
                      </span>
                      <span
                        className={`font-medium ${
                          parseFloat(modalStats.conversionPct) >= 50
                            ? 'text-[#008a05]'
                            : modalStats.anyDecided
                              ? 'text-error'
                              : 'text-muted'
                        }`}
                      >
                        {modalStats.anyDecided ? `${modalStats.conversionPct}% conversion` : 'Pending'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={selectedGroupIndex === 0}
                      className="w-8 h-8 rounded-full bg-surface-strong text-ink flex items-center justify-center disabled:opacity-30 hover:bg-hairline-soft transition-colors"
                      aria-label="Previous party"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={selectedGroupIndex === partyGroups.length - 1}
                      className="w-8 h-8 rounded-full bg-surface-strong text-ink flex items-center justify-center disabled:opacity-30 hover:bg-hairline-soft transition-colors"
                      aria-label="Next party"
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupIndex(null)}
                      className="w-8 h-8 rounded-full bg-white border border-hairline text-ink flex items-center justify-center hover:bg-surface-soft transition-colors ml-1"
                      aria-label="Close modal"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Product quick-jump pills */}
                {selectedGroup.rows.length > 1 && (
                  <div
                    className="flex gap-1.5 mt-3 overflow-x-auto pb-0.5"
                    style={{ scrollbarWidth: 'none' }}
                  >
                    {selectedGroup.rows.map((row, idx) => {
                      const edit = orderEdits[row.productId] || {}
                      const isDirty = dirtyIds.has(row.productId)
                      const isSaved = savedIds.has(row.productId)
                      return (
                        <button
                          key={row.productId}
                          type="button"
                          onClick={() => scrollToProduct(row.productId)}
                          className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors border ${
                            isSaved
                              ? 'bg-[#f4fbf4] text-[#008a05] border-[#b7e1b9]'
                              : isDirty
                                ? 'bg-[#fef8eb] text-[#9a5b00] border-[#f5d896]'
                                : edit.order_yes_no === true
                                  ? 'bg-ink text-white border-ink'
                                  : edit.order_yes_no === false
                                    ? 'bg-[#fff5f4] text-error border-[#f5c2b8]'
                                    : 'bg-white text-muted border-hairline hover:border-border-strong'
                          }`}
                        >
                          {idx + 1}.{' '}
                          {row.productName.length > 14
                            ? row.productName.slice(0, 13) + '...'
                            : row.productName}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5 bg-surface-soft space-y-3">
                {selectedGroup.rows.map((row) => {
                  const edit = orderEdits[row.productId] || {}
                  const isSaved = savedIds.has(row.productId)
                  const isSaving = saving[row.productId]
                  const isDirty = dirtyIds.has(row.productId)
                  const parsedKg = parseQuantityToKg(qtyRaw[row.productId])
                  const showHint =
                    edit.order_yes_no === true &&
                    qtyRaw[row.productId] &&
                    parsedKg !== null &&
                    !/^\d+(\.\d+)?$/.test(String(qtyRaw[row.productId]).trim())

                  return (
                    <div
                      key={row.productId}
                      ref={(el) => {
                        productRefs.current[row.productId] = el
                      }}
                      className={`bg-white rounded-card border p-4 sm:p-5 transition-colors ${
                        isSaved
                          ? 'border-[#b7e1b9]'
                          : isDirty
                            ? 'border-[#f5d896]'
                            : 'border-hairline'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div>
                          <p className="text-[15px] font-semibold text-ink leading-snug">
                            {row.productName}
                          </p>
                          {row.matchedWith && (
                            <p className="text-xs text-muted italic mt-0.5">{row.matchedWith}</p>
                          )}
                          <div className="mt-1.5">
                            {renderPartyInline(row.partyName, row.partyCode)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="text"
                            value={row.quantity || ''}
                            readOnly
                            className="w-28 px-3 py-1.5 bg-surface-soft border border-hairline-soft rounded-lg text-xs font-medium text-ink outline-none"
                          />
                          {isSaved && (
                            <span className="inline-flex items-center gap-1 text-[#008a05] text-xs font-semibold">
                              <CheckIcon className="w-3.5 h-3.5" />
                              Saved
                            </span>
                          )}
                          {!isSaved && isDirty && (
                            <span className="text-[#9a5b00] text-xs font-medium">Unsaved</span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <p className="text-[11px] font-semibold text-muted mb-1.5">Order?</p>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEdit(row.productId, 'order_yes_no', true)}
                              className={`flex-1 h-10 rounded-lg text-xs font-medium transition-colors ${
                                edit.order_yes_no === true
                                  ? 'bg-[#008a05] text-white'
                                  : 'bg-surface-soft border border-hairline text-muted hover:text-ink'
                              }`}
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(row.productId, 'order_yes_no', false)}
                              className={`flex-1 h-10 rounded-lg text-xs font-medium transition-colors ${
                                edit.order_yes_no === false
                                  ? 'bg-error text-white'
                                  : 'bg-surface-soft border border-hairline text-muted hover:text-ink'
                              }`}
                            >
                              No
                            </button>
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] font-semibold text-muted mb-1.5">
                            Qty
                            {showHint && (
                              <span className="ml-1 text-ink font-normal">= {parsedKg} kg</span>
                            )}
                          </p>
                          {edit.order_yes_no === true ? (
                            <input
                              type="text"
                              value={qtyRaw[row.productId] ?? ''}
                              onChange={(e) => handleQtyInput(row.productId, e.target.value)}
                              className="ds-input-compact w-full h-10 font-medium"
                              placeholder="e.g. 2x500gm"
                            />
                          ) : (
                            <div className="h-10 flex items-center text-muted-soft text-sm px-1">
                              {edit.order_yes_no === false ? '0 kg' : '—'}
                            </div>
                          )}
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-[11px] font-semibold text-muted mb-1.5">Remarks</p>
                          <input
                            type="text"
                            value={edit.notes || ''}
                            onChange={(e) => handleEdit(row.productId, 'notes', e.target.value)}
                            className="ds-input-compact w-full h-10 text-xs"
                            placeholder="Add remarks..."
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-[11px] font-semibold text-muted mb-1.5">Save</p>
                          {isSaved ? (
                            <div className="h-10 flex items-center text-[#008a05] font-medium text-sm gap-1">
                              <CheckIcon className="w-4 h-4" />
                              Saved
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => saveOrder(row.productId)}
                              disabled={isSaving || edit.order_yes_no === null}
                              className="w-full h-10 rounded-lg bg-rausch hover:bg-rausch-active disabled:bg-rausch-disabled text-white text-xs font-medium transition-colors"
                            >
                              {isSaving ? 'Saving...' : isDirty ? 'Save changes' : 'Save'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Sticky Footer */}
              <div className="px-5 sm:px-7 py-3.5 border-t border-hairline bg-white shrink-0">
                <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted">Total qty</span>
                    <span className="text-sm font-semibold text-ink tabular-nums">
                      {modalStats.totalOrderQty > 0 ? `${modalStats.totalOrderQty} kg` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted">Conversion</span>
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        parseFloat(modalStats.conversionPct) >= 50
                          ? 'text-[#008a05]'
                          : modalStats.anyDecided
                            ? 'text-error'
                            : 'text-muted'
                      }`}
                    >
                      {modalStats.anyDecided ? `${modalStats.conversionPct}%` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-muted">Ordered</span>
                    <span className="text-sm font-semibold text-ink tabular-nums">
                      {modalStats.orderedCount}/{selectedGroup.totalSamples}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => bulkSaveGroup(selectedGroup)}
                    disabled={bulkSaving || !modalStats.anyDecided}
                    className="ml-auto px-5 h-10 rounded-lg bg-rausch hover:bg-rausch-active disabled:bg-rausch-disabled text-white text-sm font-medium transition-colors flex items-center gap-2"
                  >
                    {bulkSaving
                      ? 'Saving all...'
                      : modalStats.hasUnsaved
                        ? 'Save all changes'
                        : 'Save all'}
                  </button>
                  <span className="hidden sm:block text-xs text-muted-soft">
                    Esc · Left / Right
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
