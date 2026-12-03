import { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import Layout from '../components/Layout'
import { API } from '../config'
import {
  UsersIcon,
  BuildingIcon,
  MapPinIcon,
  UploadIcon,
  CheckIcon,
} from '../components/Icons'

export default function Admin() {
  const token = localStorage.getItem('token')

  const [activeTab, setActiveTab] = useState('users')
  const [users, setUsers] = useState([])
  const [parties, setParties] = useState([])
  const [cities, setCities] = useState([])
  const [salespersons, setSalespersons] = useState([])
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState(null)
  const [importCreatedBy, setImportCreatedBy] = useState('')
  const [tallyResult, setTallyResult] = useState(null)

  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    full_name: '',
    role: 'data_entry',
    salesperson_id: '',
  })
  const [newParty, setNewParty] = useState({
    party_name: '',
    phone_number: '',
    sales_person_name: '',
  })
  const [newCity, setNewCity] = useState({ name: '', state: '', is_moradabad: false })
  const [newSP, setNewSP] = useState({ name: '', phone_number: '' })

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const [u, p, c, s] = await Promise.all([
        axios.get(`${API}/users`, { headers }),
        axios.get(`${API}/parties`, { headers }),
        axios.get(`${API}/cities`, { headers }),
        axios.get(`${API}/salespersons`, { headers }),
      ])
      setUsers(u.data)
      setParties(p.data)
      setCities(c.data)
      setSalespersons(s.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    let active = true
    const headers = { Authorization: `Bearer ${token}` }
    const loadAll = async () => {
      try {
        const [u, p, c, s] = await Promise.all([
          axios.get(`${API}/users`, { headers }),
          axios.get(`${API}/parties`, { headers }),
          axios.get(`${API}/cities`, { headers }),
          axios.get(`${API}/salespersons`, { headers }),
        ])
        if (!active) return
        setUsers(u.data)
        setParties(p.data)
        setCities(c.data)
        setSalespersons(s.data)
      } catch (err) {
        console.error(err)
      } finally {
        if (active) setLoading(false)
      }
    }
    loadAll()
    return () => {
      active = false
    }
  }, [token])

  const showSuccess = (msg) => {
    setSuccess(msg)
    setTimeout(() => setSuccess(''), 3000)
  }
  const showError = (msg) => {
    setError(msg)
    setTimeout(() => setError(''), 3000)
  }

  const handleImport = async (type, file) => {
    if (!file) return
    if (type === 'samples' && !importCreatedBy) {
      showError('Please select whose sheet you are importing.')
      return
    }
    setImporting(true)
    setImportResult(null)
    const formData = new FormData()
    formData.append('file', file)
    if (type === 'samples') formData.append('created_by', importCreatedBy)
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
    try {
      const res = await axios.post(`${API}/import/${type}`, formData, { headers })
      setImportResult({ type: 'success', ...res.data })
      setImportCreatedBy('')
      fetchAll()
    } catch (err) {
      setImportResult({
        type: 'error',
        message: err.response?.data?.message || 'Import failed',
      })
    } finally {
      setImporting(false)
    }
  }

  const handleTallyImport = async (file) => {
    if (!file) return
    setImporting(true)
    setTallyResult(null)
    const formData = new FormData()
    formData.append('file', file)
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' }
    try {
      const res = await axios.post(`${API}/import/tally`, formData, { headers })
      setTallyResult({ type: 'success', ...res.data })
    } catch (err) {
      setTallyResult({
        type: 'error',
        message: err.response?.data?.message || 'Import failed',
      })
    } finally {
      setImporting(false)
    }
  }

  const addUser = async () => {
    if (!newUser.username || !newUser.password || !newUser.full_name) {
      showError('Please fill in all required fields.')
      return
    }
    const headers = { Authorization: `Bearer ${token}` }
    try {
      await axios.post(`${API}/users`, newUser, { headers })
      showSuccess('User added.')
      setNewUser({
        username: '',
        password: '',
        full_name: '',
        role: 'data_entry',
        salesperson_id: '',
      })
      fetchAll()
    } catch (err) {
      showError(err.response?.data?.message || 'Error adding user')
    }
  }

  const addParty = async () => {
    if (!newParty.party_name) {
      showError('Please enter a party name.')
      return
    }
    const headers = { Authorization: `Bearer ${token}` }
    try {
      await axios.post(`${API}/parties`, newParty, { headers })
      showSuccess('Party added.')
      setNewParty({ party_name: '', phone_number: '', sales_person_name: '' })
      fetchAll()
    } catch (err) {
      showError(err.response?.data?.message || 'Error adding party')
    }
  }

  const addCity = async () => {
    if (!newCity.name) {
      showError('Please enter a city name.')
      return
    }
    const headers = { Authorization: `Bearer ${token}` }
    try {
      await axios.post(`${API}/cities`, newCity, { headers })
      showSuccess('City added.')
      setNewCity({ name: '', state: '', is_moradabad: false })
      fetchAll()
    } catch (err) {
      showError(err.response?.data?.message || 'Error adding city')
    }
  }

  const addSP = async () => {
    if (!newSP.name) {
      showError('Please enter a salesperson name.')
      return
    }
    const headers = { Authorization: `Bearer ${token}` }
    try {
      await axios.post(`${API}/salespersons`, newSP, { headers })
      showSuccess('Salesperson added.')
      setNewSP({ name: '', phone_number: '' })
      fetchAll()
    } catch (err) {
      showError(err.response?.data?.message || 'Error adding salesperson')
    }
  }

  const tabs = [
    { id: 'users', label: 'Users', Icon: UsersIcon },
    { id: 'parties', label: 'Parties', Icon: BuildingIcon },
    { id: 'salespersons', label: 'Salespersons', Icon: UsersIcon },
    { id: 'cities', label: 'Cities', Icon: MapPinIcon },
    { id: 'import', label: 'Import', Icon: UploadIcon },
  ]

  const primaryBtnCls =
    'mt-4 h-10 px-5 rounded-lg bg-rausch hover:bg-rausch-active text-white text-sm font-medium disabled:bg-rausch-disabled transition-colors'

  return (
    <Layout>
      <div className="max-w-5xl space-y-6">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink">
            Admin
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage team accounts, parties, locations, and CSV imports.
          </p>
        </div>

        {/* Alerts */}
        {success && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-lg border border-[#b7e1b9] bg-[#f4fbf4] text-[#008a05] text-sm font-medium">
            <CheckIcon className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}
        {error && (
          <div className="px-4 py-3 rounded-lg border border-[#f5c2b8] bg-[#fff5f4] text-error text-sm">
            {error}
          </div>
        )}

        {/* Underline Tabs */}
        <div className="border-b border-hairline flex gap-6 overflow-x-auto">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative pb-3.5 inline-flex items-center gap-2 text-sm whitespace-nowrap transition-colors ${
                  active ? 'text-ink font-semibold' : 'text-muted font-medium hover:text-ink'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
                {active && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />}
              </button>
            )
          })}
        </div>

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div className="space-y-5">
            <div className="ds-card p-5 sm:p-6">
              <h3 className="text-base font-semibold text-ink mb-4">Add new user</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ds-input"
                  placeholder="Full Name *"
                  value={newUser.full_name}
                  onChange={(e) => setNewUser((u) => ({ ...u, full_name: e.target.value }))}
                />
                <input
                  className="ds-input"
                  placeholder="Username *"
                  value={newUser.username}
                  onChange={(e) => setNewUser((u) => ({ ...u, username: e.target.value }))}
                />
                <input
                  className="ds-input"
                  type="password"
                  placeholder="Password *"
                  value={newUser.password}
                  onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                />
                <select
                  className="ds-input"
                  value={newUser.role}
                  onChange={(e) => setNewUser((u) => ({ ...u, role: e.target.value }))}
                >
                  <option value="data_entry">Data Entry</option>
                  <option value="salesperson">Salesperson</option>
                  <option value="calculation">Calculation</option>
                  <option value="admin">Admin</option>
                </select>
                {newUser.role === 'salesperson' && (
                  <select
                    className="ds-input"
                    value={newUser.salesperson_id}
                    onChange={(e) =>
                      setNewUser((u) => ({ ...u, salesperson_id: e.target.value }))
                    }
                  >
                    <option value="">Link salesperson (optional)</option>
                    {salespersons.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <button type="button" onClick={addUser} className={primaryBtnCls}>
                Add user
              </button>
            </div>

            <div className="ds-card overflow-hidden">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                <h3 className="text-base font-semibold text-ink">Users</h3>
                <span className="text-sm text-muted">{users.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-muted text-sm">Loading...</div>
              ) : (
                <div className="divide-y divide-hairline-soft">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-ink text-white text-xs font-semibold flex items-center justify-center shrink-0">
                          {u.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-ink">{u.full_name}</p>
                          <p className="text-xs text-muted">@{u.username}</p>
                        </div>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-full font-medium bg-surface-soft border border-hairline-soft text-ink capitalize">
                        {u.role?.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PARTIES TAB */}
        {activeTab === 'parties' && (
          <div className="space-y-5">
            <div className="ds-card p-5 sm:p-6">
              <h3 className="text-base font-semibold text-ink mb-4">Add new party</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ds-input"
                  placeholder="Party Name *"
                  value={newParty.party_name}
                  onChange={(e) => setNewParty((p) => ({ ...p, party_name: e.target.value }))}
                />
                <input
                  className="ds-input"
                  placeholder="Phone Number"
                  value={newParty.phone_number}
                  onChange={(e) => setNewParty((p) => ({ ...p, phone_number: e.target.value }))}
                />
                <input
                  className="ds-input"
                  placeholder="Sales Person Name"
                  value={newParty.sales_person_name}
                  onChange={(e) =>
                    setNewParty((p) => ({ ...p, sales_person_name: e.target.value }))
                  }
                />
              </div>
              <button type="button" onClick={addParty} className={primaryBtnCls}>
                Add party
              </button>
            </div>

            <div className="ds-card overflow-hidden">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                <h3 className="text-base font-semibold text-ink">Parties</h3>
                <span className="text-sm text-muted">{parties.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-muted text-sm">Loading...</div>
              ) : (
                <div className="divide-y divide-hairline-soft max-h-96 overflow-y-auto">
                  {parties.slice(0, 100).map((p) => (
                    <div key={p.id} className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="text-sm font-medium text-ink">{p.party_name}</p>
                        <p className="text-xs text-muted font-mono">{p.party_code}</p>
                      </div>
                      {p.phone_number && (
                        <span className="text-xs text-muted">{p.phone_number}</span>
                      )}
                    </div>
                  ))}
                  {parties.length > 100 && (
                    <div className="px-5 py-3 text-xs text-muted text-center">
                      Showing first 100 of {parties.length} parties
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SALESPERSONS TAB */}
        {activeTab === 'salespersons' && (
          <div className="space-y-5">
            <div className="ds-card p-5 sm:p-6">
              <h3 className="text-base font-semibold text-ink mb-4">Add new salesperson</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ds-input"
                  placeholder="Name *"
                  value={newSP.name}
                  onChange={(e) => setNewSP((s) => ({ ...s, name: e.target.value }))}
                />
                <input
                  className="ds-input"
                  placeholder="Phone Number"
                  value={newSP.phone_number}
                  onChange={(e) => setNewSP((s) => ({ ...s, phone_number: e.target.value }))}
                />
              </div>
              <button type="button" onClick={addSP} className={primaryBtnCls}>
                Add salesperson
              </button>
            </div>

            <div className="ds-card overflow-hidden">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                <h3 className="text-base font-semibold text-ink">Salespersons</h3>
                <span className="text-sm text-muted">{salespersons.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-muted text-sm">Loading...</div>
              ) : (
                <div className="divide-y divide-hairline-soft">
                  {salespersons.map((s) => (
                    <div key={s.id} className="flex items-center justify-between px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-surface-strong text-ink text-xs font-semibold flex items-center justify-center">
                          {s.name?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-ink">{s.name}</p>
                          {s.phone_number && (
                            <p className="text-xs text-muted">{s.phone_number}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CITIES TAB */}
        {activeTab === 'cities' && (
          <div className="space-y-5">
            <div className="ds-card p-5 sm:p-6">
              <h3 className="text-base font-semibold text-ink mb-4">Add new city</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ds-input"
                  placeholder="City Name *"
                  value={newCity.name}
                  onChange={(e) => setNewCity((c) => ({ ...c, name: e.target.value }))}
                />
                <input
                  className="ds-input"
                  placeholder="State"
                  value={newCity.state}
                  onChange={(e) => setNewCity((c) => ({ ...c, state: e.target.value }))}
                />
                <label className="flex items-center gap-2.5 text-sm text-body cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={newCity.is_moradabad}
                    onChange={(e) =>
                      setNewCity((c) => ({ ...c, is_moradabad: e.target.checked }))
                    }
                    className="w-4 h-4 rounded border-border-strong accent-ink"
                  />
                  Mark as Moradabad region
                </label>
              </div>
              <button type="button" onClick={addCity} className={primaryBtnCls}>
                Add city
              </button>
            </div>

            <div className="ds-card overflow-hidden">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                <h3 className="text-base font-semibold text-ink">Cities</h3>
                <span className="text-sm text-muted">{cities.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-muted text-sm">Loading...</div>
              ) : (
                <div className="divide-y divide-hairline-soft max-h-96 overflow-y-auto">
                  {cities.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="text-sm font-medium text-ink">{c.name}</p>
                        <p className="text-xs text-muted">{c.state}</p>
                      </div>
                      {c.is_moradabad && (
                        <span className="text-xs bg-surface-soft border border-hairline text-ink px-2.5 py-0.5 rounded-full font-medium">
                          Moradabad
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* IMPORT TAB */}
        {activeTab === 'import' && (
          <div className="space-y-5">
            {importResult && (
              <div
                className={`px-4 py-3 rounded-lg text-sm border ${
                  importResult.type === 'success'
                    ? 'bg-[#f4fbf4] border-[#b7e1b9] text-[#008a05]'
                    : 'bg-[#fff5f4] border-[#f5c2b8] text-error'
                }`}
              >
                {importResult.type === 'success' ? (
                  <div>
                    <p className="font-semibold">{importResult.message}</p>
                    <p className="mt-1">
                      Imported: {importResult.success} · Skipped: {importResult.skipped}
                    </p>
                    {importResult.errors?.length > 0 && (
                      <p className="mt-1 text-xs text-error">
                        Errors: {importResult.errors.join(', ')}
                      </p>
                    )}
                  </div>
                ) : (
                  <p>{importResult.message}</p>
                )}
              </div>
            )}

            {/* Party Import */}
            <div className="ds-card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-ink">Import Party Master</h3>
                  <p className="text-xs text-muted mt-1">
                    CSV columns: UNIQUE ID, PARTY NAME, PHONE NUMBER, STATION, SALES PERSON NAME
                  </p>
                </div>
                <span className="text-xs bg-surface-soft border border-hairline text-ink px-2.5 py-1 rounded-full font-medium shrink-0">
                  Party Master
                </span>
              </div>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => handleImport('parties', e.target.files[0])}
                disabled={importing}
                className="text-sm text-body file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border file:border-hairline file:text-sm file:font-medium file:bg-white file:text-ink hover:file:bg-surface-soft file:cursor-pointer"
              />
              {importing && <span className="text-xs text-muted ml-3">Importing...</span>}
            </div>

            {/* Sample Import */}
            <div className="ds-card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-ink">Import Sample History</h3>
                  <p className="text-xs text-muted mt-1">
                    CSV columns: Timestamp, Sales Person Name, Party Name, Station, Order Recieved
                    Date, Product Name 1, Product 1 Qty, Matched With
                  </p>
                </div>
                <span className="text-xs bg-surface-soft border border-hairline text-ink px-2.5 py-1 rounded-full font-medium shrink-0">
                  Dev Status
                </span>
              </div>

              <div className="mb-4 p-4 bg-surface-soft border border-hairline rounded-lg">
                <label className="text-xs font-semibold text-ink block mb-2">
                  Select sheet owner
                </label>
                <select
                  value={importCreatedBy}
                  onChange={(e) => setImportCreatedBy(e.target.value)}
                  className="ds-input-compact bg-white pr-8"
                >
                  <option value="">Select user...</option>
                  <option value="2">Shushil Kumar</option>
                  <option value="3">Mukesh Shukla</option>
                </select>
              </div>

              <input
                type="file"
                accept=".csv"
                onChange={(e) => handleImport('samples', e.target.files[0])}
                disabled={importing || !importCreatedBy}
                className={`text-sm text-body file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border file:border-hairline file:text-sm file:font-medium ${
                  importCreatedBy
                    ? 'file:bg-white file:text-ink hover:file:bg-surface-soft file:cursor-pointer'
                    : 'file:bg-surface-soft file:text-muted-soft opacity-60 cursor-not-allowed'
                }`}
              />
              {!importCreatedBy && (
                <span className="text-xs text-muted ml-3">Select sheet owner first</span>
              )}
              {importing && <span className="text-xs text-muted ml-3">Importing...</span>}
            </div>

            {/* Tally Import */}
            <div className="ds-card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-base font-semibold text-ink">
                    Import Tally Movement Analysis
                  </h3>
                  <p className="text-xs text-muted mt-1">
                    Party-wise CSV export from Tally to auto-fill order status and quantities
                  </p>
                </div>
                <span className="text-xs bg-surface-soft border border-hairline text-ink px-2.5 py-1 rounded-full font-medium shrink-0">
                  Tally Export
                </span>
              </div>

              {tallyResult && (
                <div
                  className={`mb-4 px-4 py-3 rounded-lg text-sm border ${
                    tallyResult.type === 'success'
                      ? 'bg-[#f4fbf4] border-[#b7e1b9] text-[#008a05]'
                      : 'bg-[#fff5f4] border-[#f5c2b8] text-error'
                  }`}
                >
                  {tallyResult.type === 'success' ? (
                    <div className="space-y-1">
                      <p className="font-semibold">{tallyResult.message}</p>
                      <p>
                        Party: <strong>{tallyResult.party}</strong> ({tallyResult.party_code})
                      </p>
                      <p>Duration: {tallyResult.date_range}</p>
                      <p>
                        Tally total: <strong>{tallyResult.tally_total_kg} kg</strong>
                      </p>
                      <p>
                        Sample qty: <strong>{tallyResult.sample_qty_kg} kg</strong>
                      </p>
                      <p>
                        Net order: <strong>{tallyResult.net_order_kg} kg</strong>
                      </p>
                      <p>
                        Order: <strong>{tallyResult.order_yes ? 'YES' : 'NO'}</strong>
                      </p>
                      <p>
                        Products updated: <strong>{tallyResult.products_updated}</strong>
                      </p>
                    </div>
                  ) : (
                    <p>{tallyResult.message}</p>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3">
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => handleTallyImport(e.target.files[0])}
                  className="text-sm text-body file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border file:border-hairline file:text-sm file:font-medium file:bg-white file:text-ink hover:file:bg-surface-soft file:cursor-pointer"
                  disabled={importing}
                />
                {importing && <span className="text-xs text-muted">Processing...</span>}
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-surface-soft rounded-card border border-hairline-soft p-5">
              <h3 className="text-sm font-semibold text-ink mb-2.5">Import instructions</h3>
              <ol className="space-y-1.5 text-xs text-muted list-decimal list-inside">
                <li>Download CSV from Google Sheets</li>
                <li>Import Party Master first</li>
                <li>Then import Sample History</li>
                <li>Select whose sheet you are importing</li>
                <li>Duplicate entries are skipped automatically</li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </Layout>
  )
}
