const PROD_API = 'https://powder-coating-tool.onrender.com/api'
const rawEnv = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

// Ignore stale decommissioned Railway URL if still configured in hosting env vars
export const API =
  rawEnv && !rawEnv.includes('railway.app')
    ? rawEnv.endsWith('/api')
      ? rawEnv
      : `${rawEnv}/api`
    : import.meta.env.PROD
      ? PROD_API
      : 'http://127.0.0.1:5000/api'
