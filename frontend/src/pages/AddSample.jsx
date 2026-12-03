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
    if (partySearch.length < 1) return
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
    if (citySearch.length < 1) return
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
      <div className="max-w-[740px] mx-auto">
        <div className="mb-8 pb-6 border-b border-ferrari-elevated">
          <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-2">
            Sample Dispatch
          </p>
          <h1 className="text-[36px] font-medium leading-[1.2] tracking-[-0.36px] text-white">
            New Sample Request
          </h1>
          <p className="text-[14px] text-ferrari-body mt-1">
            Specify party, station, and powder coating formulations.
          </p>
        </div>

        {error && (
          <div className="mb-5 px-4 py-3 border border-ferrari-warning bg-ferrari-red/10 text-white text-[13px]">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-5 flex items-center gap-2 px-4 py-3 border border-ferrari-success bg-ferrari-success/10 text-white text-[13px]">
            <CheckIcon className="w-4 h-4 text-ferrari-success shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="bg-ferrari-canvas border border-ferrari-elevated">
          <div className="h-[3px] bg-ferrari-red w-full" />
          <div className="p-6 sm:p-8 space-y-6">
            {user.role === 'admin' && (
              <div>
                <label className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                  Sales Person <span className="text-ferrari-red">*</span>
                </label>
                <select
                  value={form.sales_person_id}
                  onChange={(e) => setForm((f) => ({ ...f, sales_person_id: e.target.value }))}
                  className="ferrari-input-dark"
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
              <label className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                Party <span className="text-ferrari-red">*</span>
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
                  className="ferrari-input-dark"
                  placeholder="Search party by name..."
                />

                {partySearch.length > 0 && partyResults.length > 0 && !selectedParty && (
                  <div className="absolute z-20 w-full mt-1 bg-ferrari-canvas border border-ferrari-elevated shadow-ferrari overflow-hidden max-h-56 overflow-y-auto">
                    {partyResults.map((party) => (
                      <button
                        key={party.id}
                        type="button"
                        onClick={() => selectParty(party)}
                        className="w-full text-left px-4 py-3 hover:bg-ferrari-elevated transition-colors border-b border-ferrari-elevated last:border-0"
                      >
                        <span className="text-[14px] font-bold text-white">
                          {party.party_name}
                        </span>
                        {user.role !== 'salesperson' && (
                          <span className="text-[12px] text-ferrari-body ml-2 font-mono">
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
                      className="w-full text-left px-4 py-3 hover:bg-ferrari-elevated text-ferrari-red text-[12px] font-bold tracking-[1.1px] uppercase"
                    >
                      + Party not found? Add &ldquo;{partySearch}&rdquo;
                    </button>
                  </div>
                )}

                {partySearch.length > 0 &&
                  partyResults.length === 0 &&
                  !selectedParty &&
                  !showAddParty && (
                    <div className="absolute z-20 w-full mt-1 bg-ferrari-canvas border border-ferrari-elevated shadow-ferrari overflow-hidden">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddParty(true)
                          setNewParty((p) => ({ ...p, party_name: partySearch }))
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-ferrari-elevated text-ferrari-red text-[12px] font-bold tracking-[1.1px] uppercase"
                      >
                        + Party not found? Add &ldquo;{partySearch}&rdquo;
                      </button>
                    </div>
                  )}
              </div>

              {selectedParty && (
                <div className="mt-3 flex items-center gap-3 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[1.1px] uppercase bg-ferrari-success text-white px-3 py-1 rounded-full">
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
                    className="text-[11px] font-bold tracking-[1.1px] uppercase text-ferrari-body hover:text-white underline"
                  >
                    Change
                  </button>
                </div>
              )}

              {showAddParty && (
                <div className="mt-3 p-5 bg-ferrari-elevated/50 border border-ferrari-elevated">
                  <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-3">
                    Add New Party
                  </p>
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Party Name *"
                      value={newParty.party_name}
                      onChange={(e) => setNewParty((p) => ({ ...p, party_name: e.target.value }))}
                      className="ferrari-input-dark"
                    />
                    <input
                      type="text"
                      placeholder="Phone Number"
                      value={newParty.phone_number}
                      onChange={(e) => setNewParty((p) => ({ ...p, phone_number: e.target.value }))}
                      className="ferrari-input-dark"
                    />
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={handleAddParty}
                        disabled={addingParty || !newParty.party_name}
                        className="ferrari-btn-primary flex-1"
                      >
                        {addingParty ? 'Adding...' : 'Add Party'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAddParty(false)}
                        className="ferrari-btn-outline-dark flex-1"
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
                <label className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                  Station / City <span className="text-ferrari-red">*</span>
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
                    className="ferrari-input-dark"
                    placeholder="Search city..."
                  />
                  {citySearch.length > 0 && cityResults.length > 0 && !selectedCity && (
                    <div className="absolute z-20 w-full mt-1 bg-ferrari-canvas border border-ferrari-elevated shadow-ferrari overflow-hidden max-h-48 overflow-y-auto">
                      {cityResults.map((city, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => selectCity(city)}
                          className="w-full text-left px-4 py-3 hover:bg-ferrari-elevated transition-colors border-b border-ferrari-elevated last:border-0"
                        >
                          <span className="text-[14px] font-bold text-white">{city.name}</span>
                          <span className="text-[12px] text-ferrari-body ml-2">{city.state}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                  State
                </label>
                <input
                  type="text"
                  value={selectedState}
                  readOnly
                  className="w-full bg-ferrari-elevated/40 border border-ferrari-elevated rounded-[4px] px-4 h-12 text-[14px] text-ferrari-body"
                  placeholder="Auto-filled"
                />
              </div>
            </div>

            {/* Remark */}
            <div>
              <label className="block text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body mb-2">
                Remark (Optional)
              </label>
              <input
                type="text"
                value={form.salesperson_remark}
                onChange={(e) => setForm((f) => ({ ...f, salesperson_remark: e.target.value }))}
                className="ferrari-input-dark"
                placeholder="Any special instructions..."
              />
            </div>

            {/* Products */}
            <div className="pt-4 border-t border-ferrari-elevated">
              <div className="flex items-center justify-between mb-4">
                <label className="text-[11px] font-semibold tracking-[1.1px] uppercase text-white">
                  Products <span className="text-ferrari-red">*</span>
                </label>
                <button
                  type="button"
                  onClick={addProduct}
                  className="text-[12px] font-bold tracking-[1.4px] uppercase text-ferrari-red hover:text-white transition-colors"
                >
                  + Add Product
                </button>
              </div>

              <div className="space-y-3">
                {form.products.map((product, index) => (
                  <div
                    key={index}
                    className="p-4 bg-ferrari-elevated/40 border border-ferrari-elevated"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body">
                        Product 0{index + 1}
                      </span>
                      {form.products.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeProduct(index)}
                          className="text-[11px] font-bold tracking-[1.1px] uppercase text-ferrari-red hover:underline"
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
                        className="ferrari-input-dark"
                        placeholder="Product name"
                      />
                      <input
                        type="text"
                        value={product.quantity}
                        onChange={(e) => updateProduct(index, 'quantity', e.target.value)}
                        className="ferrari-input-dark"
                        placeholder="Quantity"
                      />
                      <input
                        type="text"
                        value={product.matched_with}
                        onChange={(e) => updateProduct(index, 'matched_with', e.target.value)}
                        className="ferrari-input-dark"
                        placeholder="Matched with"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Submit */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-ferrari-elevated">
              <button
                type="button"
                onClick={handleSubmit}
                disabled={loading}
                className="ferrari-btn-primary flex-1"
              >
                {loading ? 'Submitting...' : 'Submit Request'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/samples')}
                className="ferrari-btn-outline-dark"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
