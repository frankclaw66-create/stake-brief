export const id = 'jupiter-exchange-solana'
export const caches = new Map()
export async function cache(key, ttl, fn) {
  const current = caches.get(key)
  if (current?.pending) return current.pending
  if (current?.until > Date.now()) return current.value
  const entry = {}
  entry.pending = Promise.resolve()
    .then(fn)
    .then((data) => {
      const value = { data, checked: Date.now(), ok: true }
      caches.set(key, { until: Date.now() + ttl, value })
      return value
    })
    .catch((err) => {
      const value = {
        ok: false,
        checked: Date.now(),
        reason:
          err.status === 429
            ? 'Rate limit reached'
            : err.status === 401 || err.status === 403
              ? 'Access denied'
              : 'Could not verify this source',
      }
      caches.set(key, { until: Date.now() + 30000, value })
      return value
    })
  caches.set(key, entry)
  return entry.pending
}
export async function request(url, options = {}) {
  const r = await fetch(url, { ...options, signal: AbortSignal.timeout(9000), redirect: 'error' })
  if (!r.ok)
    throw Object.assign(new Error('Source failed'), {
      status: r.status,
      retry: Number(r.headers.get('retry-after')),
    })
  return r.json()
}
export function check(ok) {
  if (!ok) throw new Error('Unrecognized response')
}
let pauseUntil = 0
export async function cg(path) {
  if (pauseUntil > Date.now()) throw Object.assign(Error('Cooling down'), { status: 429 })
  const key = process.env.COINGECKO_API_KEY
  const pro = !!key && process.env.COINGECKO_PLAN === 'pro'
  try {
    return await request('https://' + (pro ? 'pro-api' : 'api') + '.coingecko.com/api/v3/' + path, {
      headers: key ? { [pro ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key']: key } : {},
    })
  } catch (e) {
    if (e.status === 429) pauseUntil = Date.now() + Math.max(30, e.retry || 0) * 1000
    throw e
  }
}
export async function rpc(method, params, programAccounts = false) {
  const endpoint = process.env.SOLANA_RPC_URL || 'https://solana-rpc.publicnode.com'
  const scanEndpoint =
    process.env.SOLANA_STAKE_RPC_URL ||
    (endpoint === 'https://solana-rpc.publicnode.com' ? 'https://api.mainnet-beta.solana.com' : endpoint)
  const url = new URL(programAccounts ? scanEndpoint : endpoint)
  check(url.protocol === 'https:')
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
  const out = await request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
  if (out.error) throw Object.assign(new Error('RPC unavailable'), { status: out.error.code })
  check(out.result != null)
  return out.result
}
