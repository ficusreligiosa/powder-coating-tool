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

  return (
    <Layout>
      <div className="max-w-5xl space-y-8">
        <div className="pb-6 border-b border-ferrari-elevated">
          <p className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-2">
            Control Center
          </p>
          <h1 className="text-[36px] font-medium leading-[1.2] tracking-[-0.36px] text-white">
            Administration
          </h1>
          <p className="text-[14px] text-ferrari-body mt-1">
            Manage team accounts, party master data, stations, and CSV imports.
          </p>
        </div>

        {/* Alerts */}
        {success && (
          <div className="flex items-center gap-2 px-4 py-3 border border-ferrari-success bg-ferrari-success/10 text-white text-[13px]">
            <CheckIcon className="w-4 h-4 text-ferrari-success shrink-0" />
            <span>{success}</span>
          </div>
        )}
        {error && (
          <div className="px-4 py-3 border border-ferrari-warning bg-ferrari-red/10 text-white text-[13px]">
            {error}
          </div>
        )}

        {/* Sharp Underline Tabs */}
        <div className="border-b border-ferrari-elevated flex gap-7 overflow-x-auto">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative pb-4 inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.65px] uppercase whitespace-nowrap transition-colors ${
                  active ? 'text-white' : 'text-ferrari-body hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
                {active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-ferrari-red" />
                )}
              </button>
            )
          })}
        </div>

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-6">
              <h3 className="text-[18px] font-bold text-white mb-5">Add New User</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ferrari-input-dark"
                  placeholder="Full Name *"
                  value={newUser.full_name}
                  onChange={(e) => setNewUser((u) => ({ ...u, full_name: e.target.value }))}
                />
                <input
                  className="ferrari-input-dark"
                  placeholder="Username *"
                  value={newUser.username}
                  onChange={(e) => setNewUser((u) => ({ ...u, username: e.target.value }))}
                />
                <input
                  className="ferrari-input-dark"
                  type="password"
                  placeholder="Password *"
                  value={newUser.password}
                  onChange={(e) => setNewUser((u) => ({ ...u, password: e.target.value }))}
                />
                <select
                  className="ferrari-input-dark"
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
                    className="ferrari-input-dark"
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
              <button type="button" onClick={addUser} className="ferrari-btn-primary mt-5">
                Add User
              </button>
            </div>

            <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline">
              <div className="px-6 py-4 border-b border-ferrari-light-hairline bg-ferrari-light-soft flex items-center justify-between">
                <h3 className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-canvas">
                  Users
                </h3>
                <span className="ferrari-badge-pill">{users.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-ferrari-muted text-[13px] uppercase tracking-[1.1px]">
                  Loading...
                </div>
              ) : (
                <div className="divide-y divide-ferrari-light-strong">
                  {users.map((u) => (
                    <div key={u.id} className="flex items-center justify-between px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-ferrari-canvas text-white text-[12px] font-bold flex items-center justify-center shrink-0">
                          {u.full_name?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-[14px] font-bold text-ferrari-canvas">
                            {u.full_name}
                          </p>
                          <p className="text-[12px] text-ferrari-muted">@{u.username}</p>
                        </div>
                      </div>
                      <span className="ferrari-badge-pill">{u.role?.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PARTIES TAB */}
        {activeTab === 'parties' && (
          <div className="space-y-6">
            <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-6">
              <h3 className="text-[18px] font-bold text-white mb-5">Add New Party</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ferrari-input-dark"
                  placeholder="Party Name *"
                  value={newParty.party_name}
                  onChange={(e) => setNewParty((p) => ({ ...p, party_name: e.target.value }))}
                />
                <input
                  className="ferrari-input-dark"
                  placeholder="Phone Number"
                  value={newParty.phone_number}
                  onChange={(e) => setNewParty((p) => ({ ...p, phone_number: e.target.value }))}
                />
                <input
                  className="ferrari-input-dark"
                  placeholder="Sales Person Name"
                  value={newParty.sales_person_name}
                  onChange={(e) =>
                    setNewParty((p) => ({ ...p, sales_person_name: e.target.value }))
                  }
                />
              </div>
              <button type="button" onClick={addParty} className="ferrari-btn-primary mt-5">
                Add Party
              </button>
            </div>

            <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline">
              <div className="px-6 py-4 border-b border-ferrari-light-hairline bg-ferrari-light-soft flex items-center justify-between">
                <h3 className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-canvas">
                  Parties
                </h3>
                <span className="ferrari-badge-pill">{parties.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-ferrari-muted text-[13px] uppercase tracking-[1.1px]">
                  Loading...
                </div>
              ) : (
                <div className="divide-y divide-ferrari-light-strong max-h-96 overflow-y-auto">
                  {parties.slice(0, 100).map((p) => (
                    <div key={p.id} className="flex items-center justify-between px-6 py-3">
                      <div>
                        <p className="text-[14px] font-bold text-ferrari-canvas">{p.party_name}</p>
                        <p className="text-[12px] text-ferrari-muted font-mono">{p.party_code}</p>
                      </div>
                      {p.phone_number && (
                        <span className="text-[12px] text-ferrari-muted">{p.phone_number}</span>
                      )}
                    </div>
                  ))}
                  {parties.length > 100 && (
                    <div className="px-6 py-3 text-[12px] text-ferrari-muted text-center">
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
          <div className="space-y-6">
            <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-6">
              <h3 className="text-[18px] font-bold text-white mb-5">Add New Salesperson</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ferrari-input-dark"
                  placeholder="Name *"
                  value={newSP.name}
                  onChange={(e) => setNewSP((s) => ({ ...s, name: e.target.value }))}
                />
                <input
                  className="ferrari-input-dark"
                  placeholder="Phone Number"
                  value={newSP.phone_number}
                  onChange={(e) => setNewSP((s) => ({ ...s, phone_number: e.target.value }))}
                />
              </div>
              <button type="button" onClick={addSP} className="ferrari-btn-primary mt-5">
                Add Salesperson
              </button>
            </div>

            <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline">
              <div className="px-6 py-4 border-b border-ferrari-light-hairline bg-ferrari-light-soft flex items-center justify-between">
                <h3 className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-canvas">
                  Salespersons
                </h3>
                <span className="ferrari-badge-pill">{salespersons.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-ferrari-muted text-[13px] uppercase tracking-[1.1px]">
                  Loading...
                </div>
              ) : (
                <div className="divide-y divide-ferrari-light-strong">
                  {salespersons.map((s) => (
                    <div key={s.id} className="flex items-center justify-between px-6 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-ferrari-canvas text-white text-[12px] font-bold flex items-center justify-center">
                          {s.name?.charAt(0)}
                        </div>
                        <div>
                          <p className="text-[14px] font-bold text-ferrari-canvas">{s.name}</p>
                          {s.phone_number && (
                            <p className="text-[12px] text-ferrari-muted">{s.phone_number}</p>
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
          <div className="space-y-6">
            <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-6">
              <h3 className="text-[18px] font-bold text-white mb-5">Add New City</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="ferrari-input-dark"
                  placeholder="City Name *"
                  value={newCity.name}
                  onChange={(e) => setNewCity((c) => ({ ...c, name: e.target.value }))}
                />
                <input
                  className="ferrari-input-dark"
                  placeholder="State"
                  value={newCity.state}
                  onChange={(e) => setNewCity((c) => ({ ...c, state: e.target.value }))}
                />
                <label className="flex items-center gap-2.5 text-[13px] text-ferrari-body cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={newCity.is_moradabad}
                    onChange={(e) =>
                      setNewCity((c) => ({ ...c, is_moradabad: e.target.checked }))
                    }
                    className="w-4 h-4 accent-ferrari-red"
                  />
                  Mark as Moradabad region
                </label>
              </div>
              <button type="button" onClick={addCity} className="ferrari-btn-primary mt-5">
                Add City
              </button>
            </div>

            <div className="bg-white text-ferrari-canvas border border-ferrari-light-hairline">
              <div className="px-6 py-4 border-b border-ferrari-light-hairline bg-ferrari-light-soft flex items-center justify-between">
                <h3 className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-canvas">
                  Cities
                </h3>
                <span className="ferrari-badge-pill">{cities.length}</span>
              </div>
              {loading ? (
                <div className="p-8 text-center text-ferrari-muted text-[13px] uppercase tracking-[1.1px]">
                  Loading...
                </div>
              ) : (
                <div className="divide-y divide-ferrari-light-strong max-h-96 overflow-y-auto">
                  {cities.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-6 py-3">
                      <div>
                        <p className="text-[14px] font-bold text-ferrari-canvas">{c.name}</p>
                        <p className="text-[12px] text-ferrari-muted">{c.state}</p>
                      </div>
                      {c.is_moradabad && (
                        <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold tracking-[1.1px] uppercase bg-ferrari-red text-white">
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
                className={`px-4 py-3 text-[13px] border ${
                  importResult.type === 'success'
                    ? 'bg-ferrari-success/10 border-ferrari-success text-white'
                    : 'bg-ferrari-red/10 border-ferrari-warning text-white'
                }`}
              >
                {importResult.type === 'success' ? (
                  <div>
                    <p className="font-bold">{importResult.message}</p>
                    <p className="mt-1 text-ferrari-body">
                      Imported: {importResult.success} · Skipped: {importResult.skipped}
                    </p>
                    {importResult.errors?.length > 0 && (
                      <p className="mt-1 text-[12px] text-ferrari-warning">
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
            <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-[18px] font-bold text-white">Import Party Master</h3>
                  <p className="text-[13px] text-ferrari-body mt-1">
                    CSV columns: UNIQUE ID, PARTY NAME, PHONE NUMBER, STATION, SALES PERSON NAME
                  </p>
                </div>
                <span className="ferrari-badge-pill shrink-0">Party Master</span>
              </div>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => handleImport('parties', e.target.files[0])}
                disabled={importing}
                className="text-[13px] text-ferrari-body file:mr-4 file:py-2.5 file:px-6 file:border-0 file:text-[12px] file:font-bold file:tracking-[1.4px] file:uppercase file:bg-ferrari-red file:text-white hover:file:bg-ferrari-red-hover file:cursor-pointer"
              />
              {importing && (
                <span className="text-[12px] text-ferrari-body ml-3 uppercase tracking-[1.1px]">
                  Importing...
                </span>
              )}
            </div>

            {/* Sample Import */}
            <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-[18px] font-bold text-white">Import Sample History</h3>
                  <p className="text-[13px] text-ferrari-body mt-1">
                    CSV columns: Timestamp, Sales Person Name, Party Name, Station, Order Recieved
                    Date, Product Name 1, Product 1 Qty, Matched With
                  </p>
                </div>
                <span className="ferrari-badge-pill shrink-0">Dev Status</span>
              </div>

              <div className="mb-4 p-4 bg-ferrari-canvas border border-ferrari-elevated">
                <label className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-body block mb-2">
                  Select Sheet Owner
                </label>
                <select
                  value={importCreatedBy}
                  onChange={(e) => setImportCreatedBy(e.target.value)}
                  className="bg-ferrari-canvas border border-ferrari-elevated rounded-[4px] px-4 h-11 text-[14px] text-white focus:outline-none focus:border-white"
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
                className={`text-[13px] text-ferrari-body file:mr-4 file:py-2.5 file:px-6 file:border-0 file:text-[12px] file:font-bold file:tracking-[1.4px] file:uppercase ${
                  importCreatedBy
                    ? 'file:bg-ferrari-red file:text-white hover:file:bg-ferrari-red-hover file:cursor-pointer'
                    : 'file:bg-ferrari-elevated file:text-ferrari-muted opacity-60 cursor-not-allowed'
                }`}
              />
              {!importCreatedBy && (
                <span className="text-[12px] text-ferrari-body ml-3">
                  Select sheet owner first
                </span>
              )}
              {importing && (
                <span className="text-[12px] text-ferrari-body ml-3 uppercase tracking-[1.1px]">
                  Importing...
                </span>
              )}
            </div>

            {/* Tally Import */}
            <div className="bg-ferrari-elevated/40 border border-ferrari-elevated p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h3 className="text-[18px] font-bold text-white">
                    Import Tally Movement Analysis
                  </h3>
                  <p className="text-[13px] text-ferrari-body mt-1">
                    Party-wise CSV export from Tally to auto-fill order status and quantities
                  </p>
                </div>
                <span className="ferrari-badge-pill shrink-0">Tally Export</span>
              </div>

              {tallyResult && (
                <div
                  className={`mb-4 px-4 py-3 text-[13px] border ${
                    tallyResult.type === 'success'
                      ? 'bg-ferrari-success/10 border-ferrari-success text-white'
                      : 'bg-ferrari-red/10 border-ferrari-warning text-white'
                  }`}
                >
                  {tallyResult.type === 'success' ? (
                    <div className="space-y-1">
                      <p className="font-bold">{tallyResult.message}</p>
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
                  className="text-[13px] text-ferrari-body file:mr-4 file:py-2.5 file:px-6 file:border-0 file:text-[12px] file:font-bold file:tracking-[1.4px] file:uppercase file:bg-ferrari-red file:text-white hover:file:bg-ferrari-red-hover file:cursor-pointer"
                  disabled={importing}
                />
                {importing && (
                  <span className="text-[12px] text-ferrari-body uppercase tracking-[1.1px]">
                    Processing...
                  </span>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="border border-ferrari-elevated bg-ferrari-canvas p-6">
              <h3 className="text-[11px] font-semibold tracking-[1.1px] uppercase text-ferrari-red mb-3">
                Import Instructions
              </h3>
              <ol className="space-y-1.5 text-[13px] text-ferrari-body list-decimal list-inside">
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
