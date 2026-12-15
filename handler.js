import { inspect } from './lib/inspect.js'
import { isAddress } from '@solana/addresses'
import { createAlerts } from './lib/alerts.js'
import { withPortfolio } from './lib/portfolio.js'
import { marketBoard, stakingYields } from './lib/explore.js'
import { scan, liquid, holding } from './lib/discovery.js'
import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { cache } from './lib/network.js'
import { identity, quote, history, market, allPrices } from './lib/markets.js'
import { position, rules, parseChange } from './lib/solana.js'
const recorded = parseChange(
  JSON.parse(await readFile(new URL('./docs/change.json', import.meta.url))).result,
)
const port = Number(process.env.PORT || 5173)
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.txt': 'text/plain',
}
const hosted = process.env.VERCEL === '1'
const alerts = hosted ? null : createAlerts()
if (!hosted) {
  const checkAlerts = () => alerts.tick().catch(() => console.warn('Background check unavailable'))
  setInterval(checkAlerts, 120000).unref()
  checkAlerts()
}
let alertRequests = 0
if (!hosted)
  setInterval(() => {
    alertRequests = 0
  }, 60000).unref()
const clients = new Map()
function limited(req) {
  const now = Date.now()
  const key = hosted
    ? req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown'
    : 'local'
  if (clients.size >= 2048) {
    for (const [ip, bucket] of clients) if (bucket.end <= now) clients.delete(ip)
    if (clients.size >= 2048 && !clients.has(key)) return true
  }
  let bucket = clients.get(key)
  if (!bucket || bucket.end <= now) {
    bucket = { end: now + 60000, hits: 0 }
    clients.set(key, bucket)
  }
  return ++bucket.hits > 20
}
async function overview() {
  const [chain, token, spot, days] = await Promise.all([
    cache('rules', 60000, rules),
    cache('id', 86400000, identity),
    cache('spot', 90000, async () => {
      const ticks = await cache('ticks', 90000, allPrices)
      if (!ticks.ok) throw Error('Unavailable')
      return quote(ticks.data)
    }),
    cache('history', 1800000, history),
  ])
  return { chain, token, spot, days, recorded }
}
export async function handle(req, res) {
  const json = (v, status = 200) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(v))
  }
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'",
  )
  try {
    if (!hosted && !['localhost:' + port, '127.0.0.1:' + port].includes(req.headers.host))
      return json({ error: 'host' }, 403)
    const route = req.url.split('?')[0]
    if (hosted && (!route.startsWith('/api/') || route.startsWith('/api/alerts')))
      return json({ error: 'missing' }, 404)
    const origin = (hosted ? 'https://' : 'http://') + req.headers.host
    if (route === '/api/alerts/key' && req.method === 'GET') return json({ publicKey: alerts.init() })
    if (route === '/api/alerts' && req.method === 'POST') {
      if (req.headers['content-type'] !== 'application/json' || req.headers.origin !== origin)
        return json({ error: 'origin' }, 403)
      if (++alertRequests > 60) return json({ error: 'rate' }, 429)
      let body = ''
      for await (const c of req) {
        body += c
        if (body.length > 6144) return json({ error: 'size' }, 413)
      }
      try {
        return json(await alerts.handle(JSON.parse(body)))
      } catch {
        return json({ error: 'Alert settings unavailable' }, 400)
      }
    }
    const assetLookup = /^\/api\/holding\/(msol|jitosol|sol)$/.exec(route)
    if (
      (assetLookup || ['/api/position', '/api/scan', '/api/inspect'].includes(route)) &&
      req.method === 'POST'
    ) {
      if (
        req.headers['content-type'] !== 'application/json' ||
        (req.headers.origin && req.headers.origin !== origin)
      )
        return json({ error: 'origin' }, 403)
      if (limited(req)) return json({ error: 'rate' }, 429)
      let body = ''
      if (Number(req.headers['content-length']) > 160) return json({ error: 'size' }, 413)
      if (hosted && req.body !== undefined) {
        body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body)
      } else {
        for await (const c of req) {
          body += c
          if (body.length > 160) return json({ error: 'size' }, 413)
        }
      }
      if (Buffer.byteLength(body) > 160) return json({ error: 'size' }, 413)
      let key
      try {
        key = JSON.parse(body).address
      } catch {}
      if (typeof key !== 'string' || key.length > 44 || !isAddress(key))
        return json({ error: 'invalid' }, 400)
      if (assetLookup) return json(await holding(assetLookup[1], key))
      if (route === '/api/inspect') return json(await inspect(key))
      if (route === '/api/scan') {
        const [record, positions] = await Promise.all([
          inspect(key).catch(() => null),
          scan(key)
            .then(withPortfolio)
            .catch(() => null),
        ])
        if (!record && !positions) return json({ error: 'unavailable' }, 503)
        return json({ ...positions, record })
      }
      return json(await position(key))
    }
    if (req.method !== 'GET') return json({ error: 'method' }, 405)
    if (route === '/api/dao-markets') return json(await marketBoard())
    if (route === '/api/staking-yields') return json(await stakingYields())
    if (route === '/api/brief') return json(await overview())
    const staking = /^\/api\/staking\/(msol|jitosol|sol)$/.exec(route)
    if (staking) return json(await liquid(staking[1]))
    if (route === '/api/marinade') return json(await liquid())
    if (route === '/api/market') return json(await market())
    const path = route === '/' ? '/index.html' : route
    if (!/^\/(assets\/)?[a-z0-9_-]+\.[a-z0-9]+$/i.test(path) || !mime[extname(path)])
      return json({ error: 'missing' }, 404)
    const file = await readFile(new URL('./public' + path, import.meta.url))
    res.writeHead(200, { 'Content-Type': mime[extname(path)] })
    res.end(file)
  } catch (e) {
    if (!res.headersSent)
      json({ error: e.code === 'ENOENT' ? 'missing' : 'unavailable' }, e.code === 'ENOENT' ? 404 : 503)
  }
}
