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
        <span className="font-mono bg-apple-parchment border border-apple-hairline text-apple-ink px-2.5 py-0.5 rounded-xs text-[12px] font-semibold">
          {partyCode || partyName || '—'}
        </span>
      )
    }
    if (user.role === 'salesperson') {
      return (
        <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
          {partyName || '—'}
        </span>
      )
    }
    return (
      <div className="flex flex-col gap-0.5">
        <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
          {partyName || '—'}
        </span>
        {partyCode && (
          <span className="text-[12px] font-mono text-apple-ink-48 bg-apple-parchment border border-apple-hairline px-2 py-0.5 rounded-xs w-fit">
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
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-[34px] font-semibold leading-[1.15] tracking-[-0.374px] text-apple-ink">
            Orders.
          </h1>
          <p className="text-[17px] tracking-[-0.374px] text-apple-ink-48 mt-1">
            Track sample conversions and record order quantities.
          </p>
        </div>

        {/* Filters + Summary Bar */}
        <div className="apple-utility-card p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-white border border-black/[0.08] rounded-full px-4 h-[44px]">
                <label
                  htmlFor="orders-duration"
                  className="text-[12px] tracking-[-0.12px] text-apple-ink-48"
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
                  className="bg-transparent text-[14px] tracking-[-0.224px] text-apple-ink font-semibold focus:outline-none cursor-pointer pr-1"
                >
                  <option value="1">Last 1 month</option>
                  <option value="3">Last 3 months</option>
                  <option value="6">Last 6 months</option>
                  <option value="12">Last 12 months</option>
                </select>
              </div>

              <div className="flex items-center gap-2 bg-white border border-black/[0.08] rounded-full px-4 h-[44px]">
                <label
                  htmlFor="orders-entryby"
                  className="text-[12px] tracking-[-0.12px] text-apple-ink-48"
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
                  className="bg-transparent text-[14px] tracking-[-0.224px] text-apple-ink font-semibold focus:outline-none cursor-pointer pr-1"
                >
                  <option value="all">All</option>
                  <option value="shushil">Shushil Kumar</option>
                  <option value="mukesh">Mukesh Shukla</option>
                </select>
              </div>

              {entryBy === 'shushil' && (
                <div className="flex items-center gap-2 bg-white border border-black/[0.08] rounded-full px-4 h-[44px]">
                  <label
                    htmlFor="orders-location"
                    className="text-[12px] tracking-[-0.12px] text-apple-ink-48"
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
                    className="bg-transparent text-[14px] tracking-[-0.224px] text-apple-ink font-semibold focus:outline-none cursor-pointer pr-1"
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
                <div className="px-4 py-2 rounded-md border border-apple-hairline bg-apple-parchment text-center min-w-[92px]">
                  <p className="text-[12px] text-apple-ink-48">Samples</p>
                  <p className="text-[21px] font-semibold text-apple-ink tabular-nums">
                    {totalSamples}
                  </p>
                </div>
                <div className="px-4 py-2 rounded-md border border-apple-hairline bg-apple-parchment text-center min-w-[92px]">
                  <p className="text-[12px] text-apple-ink-48">Orders</p>
                  <p className="text-[21px] font-semibold text-apple-blue tabular-nums">
                    {totalOrders}
                  </p>
                </div>
                <div className="px-4 py-2 rounded-md border border-apple-hairline bg-apple-parchment text-center min-w-[92px]">
                  <p className="text-[12px] text-apple-ink-48">Total qty</p>
                  <p className="text-[21px] font-semibold text-apple-ink tabular-nums">
                    {totalQty > 0 ? `${totalQty} kg` : '—'}
                  </p>
                </div>
                <div className="px-4 py-2 rounded-md border border-apple-hairline bg-apple-parchment text-center min-w-[92px]">
                  <p className="text-[12px] text-apple-ink-48">Conversion</p>
                  <p
                    className={`text-[21px] font-semibold tabular-nums ${
                      parseFloat(overallConversion) >= 50 ? 'text-[#1a7431]' : 'text-[#c13515]'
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
          <div className="apple-utility-card flex items-center justify-center py-20">
            <p className="text-[14px] text-apple-ink-48">Loading samples...</p>
          </div>
        ) : allRows.length === 0 ? (
          <div className="apple-utility-card flex flex-col items-center justify-center py-20 px-4 text-center">
            <div className="w-11 h-11 rounded-full bg-apple-parchment text-apple-ink flex items-center justify-center mb-3">
              <PackageIcon className="w-5 h-5" />
            </div>
            <p className="text-[17px] font-semibold tracking-[-0.374px] text-apple-ink">
              No samples found.
            </p>
            <p className="text-[14px] tracking-[-0.224px] text-apple-ink-48 mt-1">
              Try changing the duration or entry filters above.
            </p>
          </div>
        ) : (
          <div className="apple-utility-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-apple-pearl border-b border-apple-hairline">
                    <th className="w-3 px-3 py-3.5" />
                    <th className="text-left px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Sales person
                    </th>
                    <th className="text-left px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      City
                    </th>
                    <th className="text-left px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Date
                    </th>
                    <th className="text-left px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Product
                    </th>
                    <th className="text-left px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Sample qty
                    </th>
                    <th className="text-center px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Order?
                    </th>
                    <th className="text-left px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Order qty
                    </th>
                    <th className="text-left px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Remark
                    </th>
                    <th className="text-center px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap border-l border-apple-hairline">
                      Total qty
                    </th>
                    <th className="text-center px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap border-l border-apple-divider-soft">
                      Est. qty / sample
                    </th>
                    <th className="text-center px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap border-l border-apple-divider-soft">
                      Conversion
                    </th>
                    <th className="text-center px-4 py-3.5 text-[12px] font-semibold tracking-[-0.12px] text-apple-ink-48 whitespace-nowrap">
                      Save
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {partyGroups.map((group, gi) => (
                    <Fragment key={group.groupKey}>
                      {/* Clickable Party Header */}
                      <tr
                        onClick={() => setSelectedGroupIndex(gi)}
                        className="bg-apple-parchment border-t border-b border-apple-hairline cursor-pointer hover:bg-[#ebebef] transition-colors group"
                      >
                        <td colSpan={13} className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            {user.role === 'data_entry' ? (
                              <span className="font-mono bg-white border border-apple-hairline text-apple-ink px-2.5 py-0.5 rounded-xs text-[12px] font-semibold">
                                {group.partyCode || group.partyName}
                              </span>
                            ) : user.role === 'salesperson' ? (
                              <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
                                {group.partyName}
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
                                  {group.partyName}
                                </span>
                                {group.partyCode && (
                                  <span className="font-mono text-[12px] bg-white border border-apple-hairline text-apple-ink-48 px-2 py-0.5 rounded-xs">
                                    {group.partyCode}
                                  </span>
                                )}
                              </div>
                            )}
                            <span className="text-[12px] text-apple-ink-48">
                              {group.totalSamples}{' '}
                              {group.totalSamples === 1 ? 'sample' : 'samples'}
                            </span>
                            {group.hasDirty && (
                              <span className="text-[12px] bg-white border border-apple-focus text-apple-ink px-2.5 py-0.5 rounded-full">
                                Unsaved
                              </span>
                            )}
                            <span className="text-[12px] text-apple-blue opacity-0 group-hover:opacity-100 transition-opacity ml-auto">
                              Open party view ›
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
                            className={`border-b border-apple-divider-soft transition-colors ${
                              isDirty ? 'bg-apple-parchment/70' : 'hover:bg-apple-parchment/40'
                            }`}
                          >
                            <td className="px-3 py-3.5 border-r border-apple-divider-soft" />
                            <td className="px-4 py-3.5 text-[14px] font-semibold tracking-[-0.224px] text-apple-ink whitespace-nowrap">
                              {row.salesPerson || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-[14px] tracking-[-0.224px] text-apple-ink-80 whitespace-nowrap">
                              {row.city || '—'}
                            </td>
                            <td className="px-4 py-3.5 text-[14px] tracking-[-0.224px] text-apple-ink-48 whitespace-nowrap">
                              {new Date(row.date).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="text-[14px] font-semibold tracking-[-0.224px] text-apple-ink">
                                {row.productName}
                              </p>
                              {row.matchedWith && (
                                <p className="text-[12px] text-apple-ink-48 mt-0.5 italic">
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
                                  className="w-full px-3 py-1.5 bg-apple-parchment border border-apple-hairline rounded-sm text-[14px] text-apple-ink outline-none"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleEdit(row.productId, 'order_yes_no', true)}
                                  className={`px-3.5 py-1.5 rounded-full text-[12px] transition-transform active:scale-95 ${
                                    edit.order_yes_no === true
                                      ? 'bg-apple-blue text-white font-semibold'
                                      : 'bg-white border border-apple-hairline text-apple-ink-80 hover:border-apple-ink-48'
                                  }`}
                                >
                                  Yes
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleEdit(row.productId, 'order_yes_no', false)}
                                  className={`px-3.5 py-1.5 rounded-full text-[12px] transition-transform active:scale-95 ${
                                    edit.order_yes_no === false
                                      ? 'bg-apple-ink text-white font-semibold'
                                      : 'bg-white border border-apple-hairline text-apple-ink-80 hover:border-apple-ink-48'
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
                                    className="apple-input-compact w-28"
                                    placeholder="e.g. 2x500gm"
                                  />
                                  {qtyRaw[row.productId] &&
                                    parseQuantityToKg(qtyRaw[row.productId]) !== null &&
                                    !/^\d+(\.\d+)?$/.test(String(qtyRaw[row.productId]).trim()) && (
                                      <p className="text-[12px] text-apple-blue mt-0.5">
                                        = {parseQuantityToKg(qtyRaw[row.productId])} kg
                                      </p>
                                    )}
                                </div>
                              ) : (
                                <span className="text-[14px] text-apple-ink-48">
                                  {edit.order_yes_no === false ? '0 kg' : '—'}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <input
                                type="text"
                                value={edit.notes || ''}
                                onChange={(e) => handleEdit(row.productId, 'notes', e.target.value)}
                                className="apple-input-compact w-36 text-[12px]"
                                placeholder="Add remark..."
                              />
                            </td>

                            {isLast ? (
                              <>
                                <td className="px-4 py-3.5 text-center border-l border-apple-hairline bg-apple-pearl">
                                  <span className="text-[14px] font-semibold text-apple-ink tabular-nums">
                                    {group.totalOrderQty > 0 ? `${group.totalOrderQty} kg` : '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-center border-l border-apple-divider-soft bg-apple-pearl">
                                  <span className="text-[14px] font-semibold text-apple-ink tabular-nums">
                                    {group.totalOrderQty > 0
                                      ? `${group.estimatedQtyPerSample} kg`
                                      : '—'}
                                  </span>
                                </td>
                                <td className="px-4 py-3.5 text-center border-l border-apple-divider-soft bg-apple-pearl">
                                  <div className="flex flex-col items-center gap-0.5">
                                    <span
                                      className={`text-[14px] font-semibold tabular-nums ${
                                        parseFloat(group.conversionPct) === 100
                                          ? 'text-[#1a7431]'
                                          : parseFloat(group.conversionPct) >= 50
                                            ? 'text-apple-blue'
                                            : group.rows.some((r) => r.orderYesNo !== null)
                                              ? 'text-[#c13515]'
                                              : 'text-apple-ink-48'
                                      }`}
                                    >
                                      {group.rows.some((r) => r.orderYesNo !== null)
                                        ? `${group.conversionPct}%`
                                        : '—'}
                                    </span>
                                    <span className="text-[12px] text-apple-ink-48">
                                      {group.orderedCount}/{group.totalSamples}
                                    </span>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="border-l border-apple-hairline bg-apple-pearl" />
                                <td className="border-l border-apple-divider-soft bg-apple-pearl" />
                                <td className="border-l border-apple-divider-soft bg-apple-pearl" />
                              </>
                            )}

                            <td className="px-4 py-3.5 text-center">
                              {isSaved ? (
                                <span className="inline-flex items-center justify-center text-[#1a7431]">
                                  <CheckIcon className="w-4 h-4" />
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => saveOrder(row.productId)}
                                  disabled={isSaving || edit.order_yes_no === null}
                                  className="px-4 py-1.5 rounded-full bg-apple-blue text-white text-[12px] transition-transform active:scale-95 disabled:opacity-40 disabled:active:scale-100"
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

        {/* Fullscreen Party Modal */}
        {selectedGroup && modalStats && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-2 sm:p-4"
            onClick={(e) => e.target === e.currentTarget && setSelectedGroupIndex(null)}
          >
            <div className="bg-white w-full max-w-5xl h-[94vh] rounded-lg border border-apple-hairline flex flex-col overflow-hidden">
              {/* Modal Header */}
              <div className="px-5 sm:px-7 py-4 border-b border-apple-hairline bg-white shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {user.role === 'data_entry' ? (
                        <h2 className="text-[21px] font-semibold font-mono text-apple-ink truncate">
                          {selectedGroup.partyCode || selectedGroup.partyName}
                        </h2>
                      ) : user.role === 'salesperson' ? (
                        <h2 className="text-[21px] font-semibold tracking-[0.231px] text-apple-ink truncate">
                          {selectedGroup.partyName}
                        </h2>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-[21px] font-semibold tracking-[0.231px] text-apple-ink truncate">
                            {selectedGroup.partyName}
                          </h2>
                          {selectedGroup.partyCode && (
                            <span className="font-mono text-[12px] bg-apple-parchment border border-apple-hairline text-apple-ink-48 px-2.5 py-0.5 rounded-xs shrink-0">
                              {selectedGroup.partyCode}
                            </span>
                          )}
                        </div>
                      )}
                      <span className="text-[12px] bg-apple-parchment text-apple-ink-80 px-2.5 py-0.5 rounded-full shrink-0">
                        {selectedGroupIndex + 1} / {partyGroups.length}
                      </span>
                      {modalStats.hasUnsaved && (
                        <span className="text-[12px] border border-apple-focus text-apple-blue px-2.5 py-0.5 rounded-full shrink-0">
                          Unsaved changes
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1.5 flex-wrap text-[12px] text-apple-ink-48">
                      <span>{selectedGroup.totalSamples} samples</span>
                      <span className="font-semibold text-apple-ink">
                        {modalStats.totalOrderQty > 0
                          ? `${modalStats.totalOrderQty} kg`
                          : 'No orders yet'}
                      </span>
                      <span
                        className={`font-semibold ${
                          parseFloat(modalStats.conversionPct) >= 50
                            ? 'text-[#1a7431]'
                            : modalStats.anyDecided
                              ? 'text-apple-blue'
                              : 'text-apple-ink-48'
                        }`}
                      >
                        {modalStats.anyDecided ? `${modalStats.conversionPct}% conversion` : 'Pending'}
                      </span>
                    </div>
                  </div>

                  {/* Translucent Circular Controls (button-icon-circular) */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={goPrev}
                      disabled={selectedGroupIndex === 0}
                      className="w-9 h-9 rounded-full bg-apple-chip-gray/65 text-apple-ink flex items-center justify-center disabled:opacity-30 transition-transform active:scale-95"
                      aria-label="Previous party"
                    >
                      <ChevronLeftIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      disabled={selectedGroupIndex === partyGroups.length - 1}
                      className="w-9 h-9 rounded-full bg-apple-chip-gray/65 text-apple-ink flex items-center justify-center disabled:opacity-30 transition-transform active:scale-95"
                      aria-label="Next party"
                    >
                      <ChevronRightIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGroupIndex(null)}
                      className="w-9 h-9 rounded-full bg-apple-chip-gray/65 text-apple-ink flex items-center justify-center transition-transform active:scale-95 ml-1"
                      aria-label="Close modal"
                    >
                      <CloseIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Configurator-chip Product Quick-Jump Pills */}
                {selectedGroup.rows.length > 1 && (
                  <div
                    className="flex gap-2 mt-3 overflow-x-auto pb-0.5"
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
                          className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] transition-transform active:scale-95 border ${
                            isSaved
                              ? 'bg-[#eef8f0] text-[#1a7431] border-[#1a7431]/30'
                              : isDirty
                                ? 'bg-white text-apple-ink border-2 border-apple-focus font-semibold'
                                : edit.order_yes_no === true
                                  ? 'bg-apple-blue text-white border-apple-blue'
                                  : edit.order_yes_no === false
                                    ? 'bg-apple-parchment text-apple-ink-48 border-apple-hairline'
                                    : 'bg-white text-apple-ink-80 border-apple-hairline'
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
              <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-5 bg-apple-parchment space-y-3">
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
                      className={`apple-utility-card p-5 transition-colors ${
                        isDirty ? 'border-2 border-apple-focus' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div>
                          <p className="text-[17px] font-semibold tracking-[-0.374px] text-apple-ink leading-snug">
                            {row.productName}
                          </p>
                          {row.matchedWith && (
                            <p className="text-[12px] text-apple-ink-48 italic mt-0.5">
                              {row.matchedWith}
                            </p>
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
                            className="w-28 px-3 py-1.5 bg-apple-parchment border border-apple-hairline rounded-sm text-[12px] font-semibold text-apple-ink outline-none"
                          />
                          {isSaved && (
                            <span className="inline-flex items-center gap-1 text-[#1a7431] text-[12px] font-semibold">
                              <CheckIcon className="w-3.5 h-3.5" />
                              Saved
                            </span>
                          )}
                          {!isSaved && isDirty && (
                            <span className="text-apple-blue text-[12px] font-semibold">
                              Unsaved
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div>
                          <p className="text-[12px] font-semibold text-apple-ink-48 mb-1.5">
                            Order?
                          </p>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEdit(row.productId, 'order_yes_no', true)}
                              className={`flex-1 h-10 rounded-full text-[13px] transition-transform active:scale-95 ${
                                edit.order_yes_no === true
                                  ? 'bg-apple-blue text-white font-semibold'
                                  : 'bg-apple-parchment border border-apple-hairline text-apple-ink-80'
                              }`}
                            >
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => handleEdit(row.productId, 'order_yes_no', false)}
                              className={`flex-1 h-10 rounded-full text-[13px] transition-transform active:scale-95 ${
                                edit.order_yes_no === false
                                  ? 'bg-apple-ink text-white font-semibold'
                                  : 'bg-apple-parchment border border-apple-hairline text-apple-ink-80'
                              }`}
                            >
                              No
                            </button>
                          </div>
                        </div>

                        <div>
                          <p className="text-[12px] font-semibold text-apple-ink-48 mb-1.5">
                            Qty
                            {showHint && (
                              <span className="ml-1 text-apple-blue font-normal">
                                = {parsedKg} kg
                              </span>
                            )}
                          </p>
                          {edit.order_yes_no === true ? (
                            <input
                              type="text"
                              value={qtyRaw[row.productId] ?? ''}
                              onChange={(e) => handleQtyInput(row.productId, e.target.value)}
                              className="apple-input-compact w-full h-10"
                              placeholder="e.g. 2x500gm"
                            />
                          ) : (
                            <div className="h-10 flex items-center text-apple-ink-48 text-[14px] px-1">
                              {edit.order_yes_no === false ? '0 kg' : '—'}
                            </div>
                          )}
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-[12px] font-semibold text-apple-ink-48 mb-1.5">
                            Remarks
                          </p>
                          <input
                            type="text"
                            value={edit.notes || ''}
                            onChange={(e) => handleEdit(row.productId, 'notes', e.target.value)}
                            className="apple-input-compact w-full h-10 text-[12px]"
                            placeholder="Add remarks..."
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1">
                          <p className="text-[12px] font-semibold text-apple-ink-48 mb-1.5">Save</p>
                          {isSaved ? (
                            <div className="h-10 flex items-center text-[#1a7431] font-semibold text-[14px] gap-1">
                              <CheckIcon className="w-4 h-4" />
                              Saved
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => saveOrder(row.productId)}
                              disabled={isSaving || edit.order_yes_no === null}
                              className="w-full h-10 rounded-full bg-apple-blue text-white text-[13px] transition-transform active:scale-95 disabled:opacity-40 disabled:active:scale-100"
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

              {/* Frosted Sticky Footer (floating-sticky-bar) */}
              <div className="px-5 sm:px-8 h-16 border-t border-black/[0.08] bg-apple-parchment/80 backdrop-blur-[20px] backdrop-saturate-[180%] shrink-0 flex items-center gap-4 sm:gap-6 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] text-apple-ink-48">Total qty</span>
                  <span className="text-[14px] font-semibold text-apple-ink tabular-nums">
                    {modalStats.totalOrderQty > 0 ? `${modalStats.totalOrderQty} kg` : '—'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] text-apple-ink-48">Conversion</span>
                  <span
                    className={`text-[14px] font-semibold tabular-nums ${
                      parseFloat(modalStats.conversionPct) >= 50
                        ? 'text-[#1a7431]'
                        : modalStats.anyDecided
                          ? 'text-apple-blue'
                          : 'text-apple-ink-48'
                    }`}
                  >
                    {modalStats.anyDecided ? `${modalStats.conversionPct}%` : '—'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[12px] text-apple-ink-48">Ordered</span>
                  <span className="text-[14px] font-semibold text-apple-ink tabular-nums">
                    {modalStats.orderedCount}/{selectedGroup.totalSamples}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => bulkSaveGroup(selectedGroup)}
                  disabled={bulkSaving || !modalStats.anyDecided}
                  className="apple-btn-primary ml-auto"
                >
                  {bulkSaving
                    ? 'Saving all...'
                    : modalStats.hasUnsaved
                      ? 'Save all changes'
                      : 'Save all'}
                </button>
                <span className="hidden sm:block text-[12px] text-apple-ink-48">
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
