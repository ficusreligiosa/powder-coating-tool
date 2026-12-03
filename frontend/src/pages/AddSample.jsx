import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import Layout from '../components/Layout'
import { API } from '../config'
import { CheckIcon } from '../components/Icons'

export default function AddSample() {
  const navigate = useNavigate()
  const token = localStorage.getItem('token')
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const [salespersons, setSalespersons] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [partySearch, setPartySearch] = useState('')
  const [partyResults, setPartyResults] = useState([])
  const [selectedParty, setSelectedParty] = useState(null)
  const [showAddParty, setShowAddParty] = useState(false)
  const [newParty, setNewParty] = useState({ party_name: '', phone_number: '' })
  const [addingParty, setAddingParty] = useState(false)

  const [citySearch, setCitySearch] = useState('')
  const [cityResults, setCityResults] = useState([])
  const [selectedCity, setSelectedCity] = useState(null)
  const [selectedState, setSelectedState] = useState('')

  const [form, setForm] = useState({
    sales_person_id: '',
    party_id: '',
    party_name_direct: '',
    city_id: '',
    salesperson_remark: '',
    products: [{ product_name: '', quantity: '', matched_with: '' }],
  })

  useEffect(() => {
    if (user.role === 'admin') {
      const headers = { Authorization: `Bearer ${token}` }
      axios.get(`${API}/salespersons`, { headers }).then((r) => setSalespersons(r.data))
    }
  }, [token, user.role])

  useEffect(() => {
    if (partySearch.length < 1) {
      return
    }
    const headers = { Authorization: `Bearer ${token}` }
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`${API}/parties/search?q=${partySearch}`, { headers })
        setPartyResults(res.data)
      } catch (err) {
        console.error(err)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [partySearch, token])

  useEffect(() => {
    if (citySearch.length < 1) {
      return
    }
    const headers = { Authorization: `Bearer ${token}` }
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get(`${API}/cities/search?q=${citySearch}`, { headers })
        setCityResults(res.data)
      } catch (err) {
        console.error(err)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [citySearch, token])

  const selectParty = (party) => {
    setSelectedParty(party)
    setPartySearch(party.party_name)
    setPartyResults([])
    setForm((f) => ({ ...f, party_id: party.id, party_name_direct: '' }))
    setShowAddParty(false)
  }

  const selectCity = async (city) => {
    setCitySearch(city.name)
    setSelectedState(city.state || '')
    setCityResults([])
    if (city.from_db && city.id) {
      setSelectedCity(city)
      setForm((f) => ({ ...f, city_id: city.id }))
    } else {
      const headers = { Authorization: `Bearer ${token}` }
      try {
        const res = await axios.post(
          `${API}/cities/add-or-get`,
          { name: city.name, state: city.state },
          { headers }
        )
        setSelectedCity(res.data)
        setForm((f) => ({ ...f, city_id: res.data.id }))
      } catch (err) {
        console.error(err)
      }
    }
  }

  const handleAddParty = async () => {
    if (!newParty.party_name) return
    setAddingParty(true)
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const res = await axios.post(
        `${API}/parties`,
        {
          party_name: newParty.party_name,
          phone_number: newParty.phone_number,
        },
        { headers }
      )
      selectParty(res.data)
      setShowAddParty(false)
      setNewParty({ party_name: '', phone_number: '' })
    } catch (err) {
      setError(err.response?.data?.message || 'Error adding party')
    } finally {
      setAddingParty(false)
    }
  }

  const addProduct = () => {
    setForm((f) => ({
      ...f,
      products: [...f.products, { product_name: '', quantity: '', matched_with: '' }],
    }))
  }

  const removeProduct = (index) => {
    setForm((f) => ({
      ...f,
      products: f.products.filter((_, i) => i !== index),
    }))
  }

  const updateProduct = (index, field, value) => {
    setForm((f) => ({
      ...f,
      products: f.products.map((p, i) => (i === index ? { ...p, [field]: value } : p)),
    }))
  }

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const payload = {
        city_id: form.city_id ? parseInt(form.city_id) : null,
        salesperson_remark: form.salesperson_remark,
        products: form.products,
      }

      if (user.role === 'admin') {
        payload.sales_person_id = parseInt(form.sales_person_id)
      } else {
        const userData = JSON.parse(localStorage.getItem('user') || '{}')
        payload.sales_person_id = userData.salesperson_id
      }

      if (form.party_id) payload.party_id = form.party_id
      else if (form.party_name_direct) payload.party_name_direct = form.party_name_direct
      else {
        setError('Please select a party or enter a party name.')
        setLoading(false)
        return
      }

      await axios.post(`${API}/samples`, payload, { headers })
      setSuccess('Sample request submitted.')
      setTimeout(() => navigate('/samples'), 1500)
    } catch (err) {
      setError(err.response?.data?.message || 'Error adding sample')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div className="max-w-[680px] mx-auto">
        <div className="mb-6">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink">
            New sample request
          </h1>
          <p className="text-sm text-muted mt-1">
            Enter party, station, and product details below.
          </p>
        </div>

        {error && (
          <div className="mb-5 px-4 py-3 rounded-lg border border-[#f5c2b8] bg-[#fff5f4] text-error text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-5 flex items-center gap-2 px-4 py-3 rounded-lg border border-[#b7e1b9] bg-[#f4fbf4] text-[#008a05] text-sm font-medium">
            <CheckIcon className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="ds-card p-5 sm:p-7 space-y-6">
          {/* Sales Person — Admin only */}
          {user.role === 'admin' && (
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Sales person <span className="text-error">*</span>
              </label>
              <select
                value={form.sales_person_id}
                onChange={(e) => setForm((f) => ({ ...f, sales_person_id: e.target.value }))}
                className="ds-input"
              >
                <option value="">Select sales person...</option>
                {salespersons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Party Search */}
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              Party <span className="text-error">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={partySearch}
                onChange={(e) => {
                  const val = e.target.value
                  setPartySearch(val)
                  if (!val) setPartyResults([])
                  setSelectedParty(null)
                  setForm((f) => ({ ...f, party_id: '' }))
                  setShowAddParty(false)
                }}
                className="ds-input"
                placeholder="Search party by name..."
              />

              {partySearch.length > 0 && partyResults.length > 0 && !selectedParty && (
                <div className="absolute z-20 w-full mt-1.5 bg-white border border-hairline rounded-card shadow-float overflow-hidden max-h-56 overflow-y-auto">
                  {partyResults.map((party) => (
                    <button
                      key={party.id}
                      type="button"
                      onClick={() => selectParty(party)}
                      className="w-full text-left px-4 py-3 hover:bg-surface-soft transition-colors border-b border-hairline-soft last:border-0"
                    >
                      <span className="text-sm font-medium text-ink">{party.party_name}</span>
                      {user.role !== 'salesperson' && (
                        <span className="text-xs text-muted ml-2 font-mono">
                          {party.party_code}
                        </span>
                      )}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddParty(true)
                      setNewParty((p) => ({ ...p, party_name: partySearch }))
                      setPartyResults([])
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-surface-soft text-rausch text-sm font-medium"
                  >
                    + Add &ldquo;{partySearch}&rdquo; as a new party
                  </button>
                </div>
              )}

              {partySearch.length > 0 && partyResults.length === 0 && !selectedParty && !showAddParty && (
                <div className="absolute z-20 w-full mt-1.5 bg-white border border-hairline rounded-card shadow-float overflow-hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddParty(true)
                      setNewParty((p) => ({ ...p, party_name: partySearch }))
                    }}
                    className="w-full text-left px-4 py-3 hover:bg-surface-soft text-rausch text-sm font-medium"
                  >
                    + Add &ldquo;{partySearch}&rdquo; as a new party
                  </button>
                </div>
              )}
            </div>

            {selectedParty && (
              <div className="mt-2.5 flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-xs bg-[#f4fbf4] text-[#008a05] border border-[#b7e1b9] px-3 py-1 rounded-full font-medium">
                  <CheckIcon className="w-3.5 h-3.5" />
                  {selectedParty.party_name}{' '}
                  {user.role !== 'salesperson' && `(${selectedParty.party_code})`}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedParty(null)
                    setPartySearch('')
                    setPartyResults([])
                    setForm((f) => ({ ...f, party_id: '' }))
                  }}
                  className="text-xs font-medium text-ink underline hover:text-muted"
                >
                  Change
                </button>
              </div>
            )}

            {showAddParty && (
              <div className="mt-3 p-4 bg-surface-soft rounded-card border border-hairline">
                <p className="text-xs font-semibold text-ink mb-3">Add new party</p>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Party Name *"
                    value={newParty.party_name}
                    onChange={(e) => setNewParty((p) => ({ ...p, party_name: e.target.value }))}
                    className="ds-input"
                  />
                  <input
                    type="text"
                    placeholder="Phone Number"
                    value={newParty.phone_number}
                    onChange={(e) => setNewParty((p) => ({ ...p, phone_number: e.target.value }))}
                    className="ds-input"
                  />
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={handleAddParty}
                      disabled={addingParty || !newParty.party_name}
                      className="flex-1 h-10 rounded-lg bg-rausch hover:bg-rausch-active text-white text-sm font-medium disabled:bg-rausch-disabled transition-colors"
                    >
                      {addingParty ? 'Adding...' : 'Add Party'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddParty(false)}
                      className="flex-1 h-10 rounded-lg text-ink text-sm font-medium border border-ink bg-white hover:bg-surface-soft transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* City Live Search */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Station / City <span className="text-error">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={citySearch}
                  onChange={(e) => {
                    const val = e.target.value
                    setCitySearch(val)
                    if (!val) setCityResults([])
                    setSelectedCity(null)
                    setSelectedState('')
                    setForm((f) => ({ ...f, city_id: '' }))
                  }}
                  className="ds-input"
                  placeholder="Search city..."
                />
                {citySearch.length > 0 && cityResults.length > 0 && !selectedCity && (
                  <div className="absolute z-20 w-full mt-1.5 bg-white border border-hairline rounded-card shadow-float overflow-hidden max-h-48 overflow-y-auto">
                    {cityResults.map((city, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => selectCity(city)}
                        className="w-full text-left px-4 py-3 hover:bg-surface-soft transition-colors border-b border-hairline-soft last:border-0"
                      >
                        <span className="text-sm font-medium text-ink">{city.name}</span>
                        <span className="text-xs text-muted ml-2">{city.state}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">State</label>
              <input
                type="text"
                value={selectedState}
                readOnly
                className="w-full border border-hairline rounded-lg px-3.5 py-3 text-[15px] bg-surface-soft text-muted"
                placeholder="Auto-filled"
              />
            </div>
          </div>

          {/* Remark */}
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              Remark (optional)
            </label>
            <input
              type="text"
              value={form.salesperson_remark}
              onChange={(e) => setForm((f) => ({ ...f, salesperson_remark: e.target.value }))}
              className="ds-input"
              placeholder="Any special instructions..."
            />
          </div>

          {/* Products */}
          <div className="pt-2 border-t border-hairline-soft">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-ink">
                Products <span className="text-error">*</span>
              </label>
              <button
                type="button"
                onClick={addProduct}
                className="text-sm font-medium text-ink underline hover:text-muted transition-colors"
              >
                + Add product
              </button>
            </div>

            <div className="space-y-3">
              {form.products.map((product, index) => (
                <div
                  key={index}
                  className="p-4 bg-surface-soft rounded-card border border-hairline-soft"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-muted">
                      Product {index + 1}
                    </span>
                    {form.products.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeProduct(index)}
                        className="text-xs font-medium text-error hover:text-error-hover underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={product.product_name}
                      onChange={(e) => updateProduct(index, 'product_name', e.target.value)}
                      className="ds-input"
                      placeholder="Product name"
                    />
                    <input
                      type="text"
                      value={product.quantity}
                      onChange={(e) => updateProduct(index, 'quantity', e.target.value)}
                      className="ds-input"
                      placeholder="Quantity"
                    />
                    <input
                      type="text"
                      value={product.matched_with}
                      onChange={(e) => updateProduct(index, 'matched_with', e.target.value)}
                      className="ds-input"
                      placeholder="Matched with"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit */}
          <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-hairline-soft">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="ds-btn-primary flex-1"
            >
              {loading ? 'Submitting...' : 'Submit request'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/samples')}
              className="ds-btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
