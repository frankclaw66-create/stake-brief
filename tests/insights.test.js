import test from 'node:test'
import assert from 'node:assert/strict'
import { assessment, portfolio, changeImpact, breakEven } from '../public/insights.js'
import { DAY, dateKey } from '../public/model.js'
const now = Date.UTC(2026, 11, 15, 12)
const clock = { at: now, ms: 400, epoch: 11, slotsInEpoch: 432000, slotIndex: 200000 }
const pool = { fee: 0.002, rate: 1.4, slot: 201, at: now, epoch: 11 }
const quote = { sol: 50, solAt: now, asset: 70, at: now }
const plan = { qty: 10, goal: 690, due: dateKey(now + 3 * DAY) }
const liquid = { id: 'msol', data: { clock, pool, quote }, plan, now }
test('verdict accounts for the exit fee, target, time and illustrative APY separately', () => {
  const v = assessment({ ...liquid, yieldData: { at: now, mean: 5 } })
  assert.equal(v.value, 698.6)
  assert.ok(Math.abs(v.gain - 0.7) < 1e-12)
  assert.equal(v.warning, false)
  assert.equal(assessment({ ...liquid, plan: { ...plan, due: dateKey(now) } }).late, true)
  assert.equal(assessment({ ...liquid, plan: { ...plan, goal: 750 } }).warning, true)
})
test('missing, stale, locked and below-minimum states cannot yield a positive verdict', () => {
  for (const v of [
    assessment({ ...liquid, plan: { qty: 0.5 } }),
    assessment({ ...liquid, data: { pool: { ...pool, paused: true } } }),
    assessment({ ...liquid, requiresCheck: true, holding: { amount: 10, at: now - 200000 } }),
    assessment({ ...liquid, id: 'sol', holding: { delegated: true, unlock: now + DAY } }),
    assessment({ ...liquid, id: 'jitosol', data: { ...liquid.data, clock: { ...clock, epoch: 12 } } }),
  ]) {
    assert.ok(v.restriction)
    assert.equal(v.net, null)
    assert.ok(v.warning)
  }
  assert.equal(assessment({ ...liquid, data: { clock, pool } }).value, null)
})
test('JUP partial, existing cooldown and stay scenarios stay distinct', () => {
  const input = {
    id: 'jup',
    plan: { ...plan, mode: 'partial', part: 2 },
    now,
    data: { quote: { asset: 0.25 }, seconds: 604800 },
  }
  assert.equal(assessment(input).value, 0.5)
  assert.equal(assessment({ ...input, holding: { held: 10, end: now + DAY, locked: false } }).when, now + DAY)
  assert.equal(assessment({ ...input, plan: { ...plan, mode: 'stay' } }).net, null)
  assert.equal(assessment({ ...input, data: { quote: { asset: 0.25 } } }).when, null)
})
test('fee impact isolates the changed fee from changes in redemption and market rates', () => {
  const w = { qty: 10, baseline: { ...pool, slot: 200, rate: 1, fee: 0.001 } }
  const x = changeImpact('msol', w, pool, quote, now)
  assert.equal(x.delta, -0.014)
  assert.ok(Math.abs(x.dollars - 0.7) < 1e-10)
  assert.equal(changeImpact('msol', w, pool, null, now).dollars, null)
  assert.equal(changeImpact('msol', w, pool, quote, now + 200000), null)
  assert.equal(changeImpact('msol', w, w.baseline, quote, now), null)
})
test('JUP rule changes compare the same new request against the deadline', () => {
  const w = { chain: { seconds: 30 * 86400, slot: 20 }, plan: { ...plan, due: dateKey(now + 10 * DAY) } }
  const x = changeImpact('jup', w, { seconds: 604800, slot: 21, at: now }, null, now)
  assert.match(x.title, /23 days sooner/)
  assert.match(x.body, /now meet/)
})
test('Portfolio omits loose JUP, aggregates stake accounts once and flags incomplete coverage', () => {
  const s = {
    position: { held: 10, owner: 'owner', at: now, end: now + DAY },
    native: { accounts: [{ amount: 2, at: now, delegated: true, deactivated: null }] },
    clock,
    tokens: { jup: { amount: 120 }, msol: { amount: 1 }, at: now },
    markets: { jup: { usd: 1, at: now }, sol: { usd: 50, at: now }, msol: { usd: 70, at: now } },
  }
  const p = portfolio(s, now)
  assert.equal(p.total, 180)
  assert.equal(p.deadline, now + DAY)
  assert.equal(p.rows.length, 3)
  assert.equal(p.partial, false)
  delete s.markets.sol
  assert.equal(portfolio(s, now).total, 80)
  assert.equal(portfolio(s, now).partial, true)
  assert.equal(portfolio(s, now + DAY).total, null)
})
test('fee break-even is the first complete day covering the fee on rewards too', () => {
  for (const fee of [0.001, 0.002, 0.35]) {
    const days = breakEven(5, fee)
    assert.ok((1 - fee) * 1.05 ** (days / 365) >= 1)
    assert.ok((1 - fee) * 1.05 ** ((days - 1) / 365) < 1)
  }
  assert.equal(breakEven(0, 0.002), Infinity)
  assert.equal(breakEven(4, 0), 0)
  assert.equal(breakEven(null, 0.002), null)
})
test('a fixed request date accrues rewards before fees and includes cooldown', () => {
  const plan = { qty: 10, hold: { until: now + 30 * DAY }, due: dateKey(now + 30 * DAY) }
  const input = { ...liquid, plan, yieldData: { at: now, mean: 5 } }
  const v = assessment(input)
  assert.ok(v.late && v.when > plan.hold.until)
  assert.ok(Math.abs(v.net - 14 * 1.05 ** (30 / 365) * 0.998) < 1e-10)
  assert.equal(assessment({ ...input, yieldData: null }).when, null)
  for (const data of [{ clock, pool: { ...pool, at: now - 180001 } }, { pool }])
    assert.equal(assessment({ ...input, data }).net, null)
  assert.equal(assessment({ ...input, holding: { frozen: true } }).when, null)
  assert.equal(assessment({ ...input, plan: { ...plan, hold: { until: now - 1 } } }).when, null)
})
