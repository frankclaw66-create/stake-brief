import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { daos, findDaos, rank, reward } from '../public/daos.js'
import { markets, yieldReading } from '../lib/explore.js'
const now = Date.UTC(2026, 11, 15, 7)
const day = 86400000
const iso = (t) => new Date(t).toISOString()
const tick = {
  id: 'marinade',
  symbol: 'mnde',
  last_updated: iso(now),
  current_price: 0.1,
  market_cap: 5,
  total_volume: 0,
  price_change_percentage_7d_in_currency: -12,
}
test('Every governance profile has a distinct SPL mint, ticker and market ID', () => {
  const { keys, mints } = JSON.parse(readFileSync(new URL('../docs/dao-mints.json', import.meta.url)))
  for (const key of ['symbol', 'mint', 'id']) assert.equal(new Set(daos.map((d) => d[key])).size, 8)
  for (const d of daos) {
    const mint = mints.value[keys.indexOf(d.mint)]
    assert.equal(mint.data.parsed.type, 'mint')
    assert.equal(mint.data.parsed.info.isInitialized, true)
    assert.equal(mint.owner, 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
    assert.deepEqual(findDaos(d.mint), [d])
    assert.deepEqual(findDaos(d.symbol.toLowerCase()), [d])
    assert.deepEqual(findDaos(d.mint.toLowerCase()), [])
  }
})
test('Governance searches distinguish liquid staking assets', () => {
  assert.equal(findDaos('Jito')[0].symbol, 'JTO')
  assert.equal(findDaos('Marinade')[0].symbol, 'MNDE')
  assert.equal(findDaos('jitosol').length, 0)
  assert.equal(findDaos('msol').length, 0)
})
test('Market rankings keep losses and zero volume ahead of missing readings', () => {
  const m = markets([tick], now)
  assert.equal(m.MNDE.week, -12)
  assert.equal(m.MNDE.month, null)
  assert.equal(m.MNDE.volume, 0)
  assert.deepEqual(
    rank([null, -1, 3, 0, -2], (n) => n),
    [3, 0, -1, -2, null],
  )
})
test('Ignore unrelated, duplicate, expired and invalid quotes', () => {
  for (const row of [
    { symbol: 'msol' },
    { id: 'msol' },
    { current_price: null },
    { last_updated: iso(now - 1800001) },
    { last_updated: iso(now + 61000) },
  ])
    assert.throws(() => markets([{ ...tick, ...row }], now))
  assert.throws(() => markets([tick, tick], now))
  assert.deepEqual(Object.keys(markets([null, tick], now)), ['MNDE'])
})
const rates = Array.from({ length: 31 }, (_, i) => ({
  timestamp: iso(now - (30 - i) * day),
  apy: i === 30 ? 6 : 5,
  apyBase: i === 30 ? 6 : 5,
}))
test('30-day average requires distinct completed UTC days and excludes latest rate', () => {
  assert.deepEqual(yieldReading(rates, now), { at: now, apy: 6, mean: 5 })
  assert.equal(yieldReading(rates.slice(1), now).mean, null)
  assert.equal(yieldReading([rates[1], ...rates.slice(1)], now).mean, null)
})
test('Stale, future and incentive-boosted rates are excluded', () => {
  for (const time of [now + 2 * day, now - day]) assert.throws(() => yieldReading(rates, time))
  assert.throws(() => yieldReading([{ ...rates.at(-1), apyReward: 1 }], now))
  assert.throws(() => yieldReading([{ ...rates.at(-1), apyBase: null }], now))
})
test('SOL estimates compound over the chosen period and never invent missing rates', () => {
  assert.equal(reward(10, 365, 5), 0.5)
  assert.ok(Math.abs(reward(10, 30, 5) - 10 * (1.05 ** (30 / 365) - 1)) < 1e-10)
  assert.equal(reward(10, 30, null), null)
  assert.equal(reward(-1, 30, 5), null)
  assert.equal(reward(10, 0, 5), null)
  assert.equal(reward(10, 365, 0), 0)
})
import { afterFee } from '../public/daos.js'
test('Delayed fee applies to principal plus rewards and can reverse the ranking', () => {
  const net = (fee, apy) => afterFee('msol', 10, reward(10, 30, apy), { fee, at: now }, now).net
  assert.ok(net(0.002, 5.1) < net(0.001, 5))
  assert.ok(net(0.002, 1) < 0)
  assert.equal(afterFee('msol', 1, 0.001, { fee: 0.002, at: now }, now).reason, 'Below minimum')
  assert.equal(afterFee('msol', 10, 1, { fee: 0.002, at: now - 181000 }, now).net, undefined)
  assert.equal(afterFee('jitosol', 10, 1, undefined, now).net, undefined)
  assert.equal(afterFee('msol', 10, 1, { fee: 0.1, at: now, paused: true }, now).net, undefined)
})
