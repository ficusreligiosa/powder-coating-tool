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

  const renderPartyInline = (partyName, partyCode, dark = false) => {
    if (user.role === 'data_entry') {
      return (
        <span
          className={`font-mono px-2.5 py-0.5 rounded-[2px] text-[12px] font-semibold ${
            dark
              ? 'bg-ferrari-canvas border border-ferrari-elevated text-white'
              : 'bg-ferrari-light-soft border border-ferrari-light-hairline text-ferrari-canvas'
          }`}
        >
          {partyCode || partyName || '—'}
        </span>
      )
    }
    if (user.role === 'salesperson') {
      return (
        <span className={`text-[14px] font-bold ${dark ? 'text-white' : 'text-ferrari-canvas'}`}>
          {partyName || '—'}
        </span>
      )
    }
    return (
      <div className="flex flex-col gap-0.5">
        <span className={`text-[14px] font-bold ${dark ? 'text-white' : 'text-ferrari-canvas'}`}>
          {partyName || '—'}
        </span>
        {partyCode && (
          <span
            className={`text-[11px] font-mono px-2 py-0.5 rounded-[2px] w-fit ${
              dark
                ? 'bg-ferrari-canvas border border-ferrari-elevated text-ferrari-body'
                : 'bg-ferrari-light-soft border border-ferrari-light-hairline text-ferrari-muted'
            }`}
          >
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

  const goPrev = useCallback(() => setSelectedGroupIndex((i) => Math.max(0, i - 1)), [])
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
      <div className="space-y-8">
        {/* Page Header */}
        <div className="pb-6 border-b border-ferrari-elevated">
          <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-2">
            Conversion Desk
          </p>
          <h1 className="text-[36px] font-medium leading-[1.2] tracking-[-0.36px] text-white">
            Orders
          </h1>
          <p className="text-[14px] text-ferrari-body mt-1">
            Track sample conversions and record order quantities by party.
          </p>
        </div>

        {/* Filters + Telemetry Summary */}
        <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-5">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label
                  htmlFor="orders-duration"
                  className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2"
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
                  className="bg-ferrari-canvas border border-ferrari-elevated rounded-[4px] px-4 h-11 text-[14px] text-white focus:outline-none focus:border-white"
                >
                  <option value="1">Last 1 Month</option>
                  <option value="3">Last 3 Months</option>
                  <option value="6">Last 6 Months</option>
                  <option value="12">Last 12 Months</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="orders-entryby"
                  className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2"
                >
                  Entry By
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
                  className="bg-ferrari-canvas border border-ferrari-elevated rounded-[4px] px-4 h-11 text-[14px] text-white focus:outline-none focus:border-white"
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
                    className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2"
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
                    className="bg-ferrari-canvas border border-ferrari-elevated rounded-[4px] px-4 h-11 text-[14px] text-white focus:outline-none focus:border-white"
                  >
                    <option value="all">All Locations</option>
                    <option value="mbd">Moradabad</option>
                    <option value="rest">Other Locations</option>
                  </select>
                </div>
              )}
            </div>

            {!loading && (
              <div className="flex items-center gap-3 flex-wrap">
                <div className="px-4 py-2.5 border border-ferrari-elevated bg-ferrari-canvas text-center min-w-[96px]">
                  <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                    Samples
                  </p>
                  <p className="text-[22px] font-bold text-white tabular-nums mt-0.5">
                    {totalSamples}
                  </p>
                </div>
                <div className="px-4 py-2.5 border border-ferrari-elevated bg-ferrari-canvas text-center min-w-[96px]">
                  <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                    Orders
                  </p>
                  <p className="text-[22px] font-bold text-ferrari-success tabular-nums mt-0.5">
                    {totalOrders}
                  </p>
                </div>
                <div className="px-4 py-2.5 border border-ferrari-elevated bg-ferrari-canvas text-center min-w-[96px]">
                  <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                    Total Qty
                  </p>
                  <p className="text-[22px] font-bold text-white tabular-nums mt-0.5">
                    {totalQty > 0 ? `${totalQty} kg` : '—'}
                  </p>
                </div>
                <div className="px-4 py-2.5 border border-ferrari-red bg-ferrari-canvas text-center min-w-[104px]">
                  <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red">
                    Conversion
                  </p>
                  <p className="text-[22px] font-bold text-white tabular-nums mt-0.5">
                    {overallConversion}%
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* White Editorial Listing Table */}
        {loading ? (
          <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline flex items-center justify-center py-20">
            <p className="text-[13px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
              Loading samples...
            </p>
          </div>
        ) : allRows.length === 0 ? (
          <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline flex flex-col items-center justify-center py-20 px-4 text-center">
            <PackageIcon className="w-6 h-6 text-ferrari-muted mb-3" />
            <p className="text-[18px] font-bold text-ferrari-canvas">No samples found</p>
            <p className="text-[14px] text-ferrari-muted mt-1">
              Try changing the duration or entry filters above.
            </p>
          </div>
        ) : (
          <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-ferrari-light-soft border-b border-ferrari-light-hairline">
                    <th className="w-3 px-3 py-3.5" />
                    <th className="text-left px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      Sales Person
                    </th>
                    <th className="text-left px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      City
                    </th>
                    <th className="text-left px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      Date
                    </th>
                    <th className="text-left px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      Product
                    </th>
                    <th className="text-left px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      Sample Qty
                    </th>
                    <th className="text-center px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      Order?
                    </th>
                    <th className="text-left px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      Order Qty
                    </th>
                    <th className="text-left px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
                      Remark
                    </th>
                    <th className="text-center px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap border-l border-ferrari-light-hairline">
                      Total Qty
                    </th>
                    <th className="text-center px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap border-l border-ferrari-light-strong">
                      Est. Qty / Sample
                    </th>
                    <th className="text-center px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap border-l border-ferrari-light-strong">
                      Conversion
                    </th>
                    <th className="text-center px-4 py-3.5 text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted whitespace-nowrap">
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
                        className="bg-ferrari-light-soft border-t border-b border-ferrari-light-hairline cursor-pointer hover:bg-ferrari-light-strong transition-colors group"
                      >
                        <td colSpan={13} className="px-4 py-3">
                          <div className="flex items-center gap-3 flex-wrap">
                            {user.role === 'data_entry' ? (
                              <span className="font-mono bg-ferrari-canvas text-white px-2.5 py-0.5 text-[12px] font-semibold">
                                {group.partyCode || group.partyName}
                              </span>
                            ) : user.role === 'salesperson' ? (
                              <span className="text-[14px] font-bold text-ferrari-canvas">
                                {group.partyName}
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-[14px] font-bold text-ferrari-canvas">
                                  {group.partyName}
                                </span>
                                {group.partyCode && (
                                  <span className="font-mono text-[11px] bg-white border border-ferrari-light-hairline text-ferrari-muted px-2 py-0.5">
                                    {group.partyCode}
                                  </span>
                                )}
                              </div>
                            )}
                            <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-muted">
                              {group.totalSamples}{' '}
                              {group.totalSamples === 1 ? 'sample' : 'samples'}
                            </span>
                            {group.hasDirty && (
                              <span className="text-[11px] font-semibold tracking-[1.1px] uppercase bg-ferrari-red text-white px-2.5 py-0.5 rounded-full">
                                Unsaved
                              </span>
                            )}
                            <span className="text-[11px] font-bold tracking-[1.4px] uppercase text-ferrari-red opacity-0 group-hover:opacity-100 transition-opacity ml-auto">
                              Open Party View →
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
                            className={`border-b border-ferrari-light-strong transition-colors ${
                              isDirty
                                ? 'bg-ferrari-red/[0.04]'
                                : 'hover:bg-ferrari-light-soft/60'
                            }`}
                          >
                            <td className="px-3 py-3.5 border-r border-ferrari-light-strong" />
                            <td className="px-4 py-3.5 text-[14px] font-bold text-ferrari-canvas whitespace-nowrap">
                              {row.salesPerson || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-[13px] text-ferrari-canvas whitespace-nowrap">
                              {row.city || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-[13px] text-ferrari-muted whitespace-nowrap">
                              {new Date(row.date).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-[14px] font-bold text-ferrari-canvas">
                                {row.productName}
                              </p>
                              {row.matchedWith && (
                                <p className="text-[12px] text-ferrari-muted mt-0.5 italic">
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
                                  className="w-full px-3 py-1.5 bg-ferrari-light-soft border border-ferrari-light-hairline rounded-[4px] text-[13px] font-semibold text-ferrari-canvas outline-none"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <div className="inline-flex border border-ferrari-light-hairline">
                                <button
                                  type="button"
                                  onClick={() => handleEdit(row.productId, 'order_yes_no', true)}
                                  className={`px-3.5 py-1.5 text-[11px] font-bold tracking-[1.1px] uppercase transition-colors ${
                                    edit.order_yes_no === true
                                      ? 'bg-ferrari-success text-white'
                                      : 'bg-white text-ferrari-muted hover:text-ferrari-canvas'
                                  }`}
                                >
                                  Yes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(row.productId, 'order_yes_no', false)}
                                  className={`px-3.5 py-1.5 text-[11px] font-bold tracking-[1.1px] uppercase border-l border-ferrari-light-hairline transition-colors ${
                                    edit.order_yes_no === false
                                      ? 'bg-ferrari-red text-white'
                                      : 'bg-white text-ferrari-muted hover:text-ferrari-canvas'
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
                                    className="ferrari-input-light-compact w-28"
                                    placeholder="e.g. 2x500gm"
                                  />
                                  {qtyRaw[row.productId] &&
                                    parseQuantityToKg(qtyRaw[row.productId]) !== null &&
                                    !/^\d+(\.\d+)?$/.test(String(qtyRaw[row.productId]).trim()) && (
                                      <p className="text-[11px] font-semibold text-ferrari-red mt-0.5">
                                        = {parseQuantityToKg(qtyRaw[row.productId])} kg
                                      </p>
                                    )}
                                </div>
                              ) : (
                                <span className="text-[13px] text-ferrari-muted">
                                  {edit.order_yes_no === false ? '0 kg' : '—'}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <input
                                type="text"
                                value={edit.notes || ''}
                                onChange={(e) => handleEdit(row.productId, 'notes', e.target.value)}
                                className="ferrari-input-light-compact w-36"
                                placeholder="Add remark..."
                              />
                            </td>

                            {isLast ? (
                              <>
                                <td className="px-4 py-3.5 text-center border-l border-ferrari-light-hairline bg-ferrari-light-soft/60">
                                  <span className="text-[14px] font-bold text-ferrari-canvas tabular-nums">
                                    {group.totalOrderQty > 0 ? `${group.totalOrderQty} kg` : '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-center border-l border-ferrari-light-strong bg-ferrari-light-soft/60">
                                  <span className="text-[14px] font-bold text-ferrari-canvas tabular-nums">
                                    {group.totalOrderQty > 0
                                      ? `${group.estimatedQtyPerSample} kg`
                                      : '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-center border-l border-ferrari-light-strong bg-ferrari-light-soft/60">
                                  <div className="flex flex-col items-center gap-0.5">
                                    <span
                                      className={`text-[14px] font-bold tabular-nums ${
                                        parseFloat(group.conversionPct) === 100
                                          ? 'text-ferrari-success'
                                          : parseFloat(group.conversionPct) >= 50
                                            ? 'text-ferrari-canvas'
                                            : group.rows.some((r) => r.orderYesNo !== null)
                                              ? 'text-ferrari-red'
                                              : 'text-ferrari-muted'
                                      }`}
                                    >
                                      {group.rows.some((r) => r.orderYesNo !== null)
                                        ? `${group.conversionPct}%`
                                        : '—'}
                                    </span>
                                    <span className="text-[11px] text-ferrari-muted">
                                      {group.orderedCount}/{group.totalSamples}
                                    </span>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="border-l border-ferrari-light-hairline bg-ferrari-light-soft/60" />
                                <td className="border-l border-ferrari-light-strong bg-ferrari-light-soft/60" />
                                <td className="border-l border-ferrari-light-strong bg-ferrari-light-soft/60" />
                              </>
                            )}

                            <td className="px-4 py-3.5 text-center">
                              {isSaved ? (
                                <span className="inline-flex items-center justify-center text-ferrari-success">
                                  <CheckIcon className="w-4 h-4" />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => saveOrder(row.productId)}
                                  disabled={isSaving || edit.order_yes_no === null}
                                  className="ferrari-btn-primary-sm"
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

        {/* Fullscreen Party Modal (Dark Ferrari Editorial) */}
        {selectedGroup && modalStats && (
          <div
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2 sm:p-4"
            onClick={(e) => e.target === e.currentTarget && setSelectedGroupIndex(null)}
          >
            <div className="bg-ferrari-canvas border border-ferrari-elevated w-full max-w-5xl h-[94vh] flex flex-col overflow-hidden text-white">
              <div className="h-[3px] bg-ferrari-red w-full shrink-0" />

              {/* Modal Header */}
              <div className="px-5 sm:px-8 py-5 border-b border-ferrari-elevated bg-ferrari-canvas shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      {user.role === 'data_entry' ? (
                        <h2 className="text-[24px] font-medium font-mono text-white truncate">
                          {selectedGroup.partyCode || selectedGroup.partyName}
                        </h2>
                      ) : user.role === 'salesperson' ? (
                        <h2 className="text-[24px] font-medium tracking-[0.195px] text-white truncate">
                          {selectedGroup.partyName}
                        </h2>
                      ) : (
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <h2 className="text-[24px] font-medium tracking-[0.195px] text-white truncate">
                            {selectedGroup.partyName}
                          </h2>
                          {selectedGroup.partyCode && (
                            <span className="font-mono text-[12px] bg-ferrari-elevated text-white px-2.5 py-0.5 rounded-[2px] shrink-0">
                              {selectedGroup.partyCode}
                            </span>
                          )}
                        </div>
                      )}
                      <span className="ferrari-badge-pill shrink-0">
                        {selectedGroupIndex + 1} / {partyGroups.length}
                      </span>
                      {modalStats.hasUnsaved && (
                        <span className="text-[11px] font-semibold tracking-[1.1px] uppercase bg-ferrari-red text-white px-3 py-1 rounded-full shrink-0">
                          Unsaved changes
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-2 flex-wrap text-[12px] text-ferrari-body">
                      <span className="uppercase tracking-[1.1px]">
                        {selectedGroup.totalSamples} samples
                      </span>
                      <span className="font-bold text-white">
                        {modalStats.totalOrderQty > 0
                          ? `${modalStats.totalOrderQty} kg`
                          : 'No orders yet'}
                      </span>
                      <span
                        className={`font-bold ${
                          parseFloat(modalStats.conversionPct) >= 50
                            ? 'text-ferrari-success'
                            : modalStats.anyDecided
                              ? 'text-ferrari-red'
                              : 'text-ferrari-body'
                        }`}
                      >
                        {modalStats.anyDecided ? `${modalStats.conversionPct}% conversion` : 'Pending'}
                      </span>
                    </div>
                  </div>

                  {/* Sharp Navigation Controls */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={selectedGroupIndex === 0}
                      className="w-10 h-10 border border-ferrari-elevated text-white flex items-center justify-center disabled:opacity-30 hover:border-white transition-colors"
                      aria-label="Previous party"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={selectedGroupIndex === partyGroups.length - 1}
                      className="w-10 h-10 border border-ferrari-elevated text-white flex items-center justify-center disabled:opacity-30 hover:border-white transition-colors"
                      aria-label="Next party"
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupIndex(null)}
                      className="w-10 h-10 border border-ferrari-elevated text-white flex items-center justify-center hover:border-ferrari-red hover:text-ferrari-red transition-colors ml-1"
                      aria-label="Close modal"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Quick-Jump Product Pills */}
                {selectedGroup.rows.length > 1 && (
                  <div
                    className="flex gap-2 mt-4 overflow-x-auto pb-0.5"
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
                          className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold tracking-[1.1px] uppercase transition-colors border ${
                            isSaved
                              ? 'bg-ferrari-success text-white border-ferrari-success'
                              : isDirty
                                ? 'bg-ferrari-red text-white border-ferrari-red'
                                : edit.order_yes_no === true
                                  ? 'bg-white text-ferrari-canvas border-white'
                                  : edit.order_yes_no === false
                                    ? 'bg-ferrari-canvas text-ferrari-muted border-ferrari-elevated'
                                    : 'bg-ferrari-elevated text-white border-ferrari-elevated'
                          }`}
                        >
                          0{idx + 1}.{' '}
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
              <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 bg-[#141414] space-y-4">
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
                      className={`bg-ferrari-canvas border p-5 sm:p-6 transition-colors ${
                        isSaved
                          ? 'border-ferrari-success'
                          : isDirty
                            ? 'border-ferrari-red'
                            : 'border-ferrari-elevated'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-5">
                        <div>
                          <p className="text-[18px] font-bold text-white leading-snug">
                            {row.productName}
                          </p>
                          {row.matchedWith && (
                            <p className="text-[12px] text-ferrari-body italic mt-0.5">
                              {row.matchedWith}
                            </p>
                          )}
                          <div className="mt-2">
                            {renderPartyInline(row.partyName, row.partyCode, true)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="text"
                            value={row.quantity || ''}
                            readOnly
                            className="w-28 px-3 py-2 bg-ferrari-elevated border border-ferrari-elevated rounded-[4px] text-[12px] font-bold text-white outline-none"
                          />
                          {isSaved && (
                            <span className="inline-flex items-center gap-1 text-ferrari-success text-[11px] font-semibold tracking-[1.1px] uppercase">
                              <CheckIcon className="w-3.5 h-3.5" />
                              Saved
                            </span>
                          )}
                          {!isSaved && isDirty && (
                            <span className="text-ferrari-red text-[11px] font-semibold tracking-[1.1px] uppercase">
                              Unsaved
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                            Order?
                          </p>
                          <div className="flex border border-ferrari-elevated">
                            <button
                              type="button"
                              onClick={() => handleEdit(row.productId, 'order_yes_no', true)}
                              className={`flex-1 h-12 text-[12px] font-bold tracking-[1.4px] uppercase transition-colors ${
                                edit.order_yes_no === true
                                  ? 'bg-ferrari-success text-white'
                                  : 'bg-ferrari-canvas text-ferrari-body hover:text-white'
                              }`}
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(row.productId, 'order_yes_no', false)}
                              className={`flex-1 h-12 text-[12px] font-bold tracking-[1.4px] uppercase border-l border-ferrari-elevated transition-colors ${
                                edit.order_yes_no === false
                                  ? 'bg-ferrari-red text-white'
                                  : 'bg-ferrari-canvas text-ferrari-body hover:text-white'
                              }`}
                            >
                              No
                            </button>
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                            Qty
                            {showHint && (
                              <span className="ml-1.5 text-ferrari-red normal-case font-bold">
                                = {parsedKg} kg
                              </span>
                            )}
                          </p>
                          {edit.order_yes_no === true ? (
                            <input
                              type="text"
                              value={qtyRaw[row.productId] ?? ''}
                              onChange={(e) => handleQtyInput(row.productId, e.target.value)}
                              className="ferrari-input-dark"
                              placeholder="e.g. 2x500gm"
                            />
                          ) : (
                            <div className="h-12 flex items-center text-ferrari-muted text-[14px] px-1">
                              {edit.order_yes_no === false ? '0 kg' : '—'}
                            </div>
                          )}
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                            Remarks
                          </p>
                          <input
                            type="text"
                            value={edit.notes || ''}
                            onChange={(e) => handleEdit(row.productId, 'notes', e.target.value)}
                            className="ferrari-input-dark"
                            placeholder="Add remarks..."
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                            Action
                          </p>
                          {isSaved ? (
                            <div className="h-12 flex items-center text-ferrari-success font-bold text-[12px] tracking-[1.4px] uppercase gap-1.5">
                              <CheckIcon className="w-4 h-4" />
                              Saved
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => saveOrder(row.productId)}
                              disabled={isSaving || edit.order_yes_no === null}
                              className="ferrari-btn-primary w-full"
                            >
                              {isSaving ? 'Saving...' : isDirty ? 'Save' : 'Save'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Sticky Dark Footer */}
              <div className="px-5 sm:px-8 py-4 border-t border-ferrari-elevated bg-ferrari-canvas shrink-0 flex items-center gap-5 flex-wrap">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                    Total Qty
                  </span>
                  <span className="text-[16px] font-bold text-white tabular-nums">
                    {modalStats.totalOrderQty > 0 ? `${modalStats.totalOrderQty} kg` : '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                    Conversion
                  </span>
                  <span
                    className={`text-[16px] font-bold tabular-nums ${
                      parseFloat(modalStats.conversionPct) >= 50
                        ? 'text-ferrari-success'
                        : modalStats.anyDecided
                          ? 'text-ferrari-red'
                          : 'text-ferrari-body'
                    }`}
                  >
                    {modalStats.anyDecided ? `${modalStats.conversionPct}%` : '—'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                    Ordered
                  </span>
                  <span className="text-[16px] font-bold text-white tabular-nums">
                    {modalStats.orderedCount}/{selectedGroup.totalSamples}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => bulkSaveGroup(selectedGroup)}
                  disabled={bulkSaving || !modalStats.anyDecided}
                  className="ferrari-btn-primary ml-auto"
                >
                  {bulkSaving
                    ? 'Saving All...'
                    : modalStats.hasUnsaved
                      ? 'Save All Changes'
                      : 'Save All'}
                </button>
                <span className="hidden sm:block text-[11px] tracking-[1.1px] uppercase text-ferrari-muted">
                  Esc · Left / Right
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
