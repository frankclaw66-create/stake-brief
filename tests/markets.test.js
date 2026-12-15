import test from 'node:test'
import assert from 'node:assert/strict'
import { identity, quote, history } from '../lib/markets.js'
import { id, cg } from '../lib/network.js'
import { addrs } from '../public/product.js'
import { DAY } from '../public/model.js'

function source(t, response) {
  t.mock.method(globalThis, 'fetch', async () => Response.json(response))
}

test('ticker alone cannot match another mint', async (t) => {
  const data = { id, symbol: 'jup', platforms: { solana: addrs.program } }
  source(t, data)
  await assert.rejects(identity())
  data.platforms.solana = addrs.mint
  assert.equal((await identity()).mint, addrs.mint)
})
test('a stale or non-positive price is unavailable', async (t) => {
  const tick = { usd: 0.2, last_updated_at: Math.floor(Date.now() / 1000) - 3600 }
  source(t, { [id]: tick })
  await assert.rejects(quote())
  tick.last_updated_at += 3600
  assert.equal((await quote()).usd, 0.2)
  tick.usd = 0
  await assert.rejects(quote())
})
test('a gap invalidates the daily series and intraday ticks are excluded', async (t) => {
  const last = Math.floor(Date.now() / DAY) * DAY
  const prices = Array.from({ length: 90 }, (_, i) => [last - (89 - i) * DAY, 0.2])
  prices.push([last + 1, 0.3])
  source(t, { prices })
  assert.equal((await history()).length, 90)
  prices.splice(8, 1)
  await assert.rejects(history())
})
test('optional key travels in the correct header and never in the URL', async (t) => {
  const key = 'test-value'
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const plan of ['demo', 'pro']) {
    process.env.COINGECKO_API_KEY = key
    process.env.COINGECKO_PLAN = plan
    await cg('simple/price')
    let [url, config] = fetch.mock.calls.at(-1).arguments
    assert.equal(new URL(url).hostname, plan === 'pro' ? 'pro-api.coingecko.com' : 'api.coingecko.com')
    assert.equal(config.headers['x-cg-' + plan + '-api-key'], key)
    assert.ok(!url.includes(key))
  }
})
