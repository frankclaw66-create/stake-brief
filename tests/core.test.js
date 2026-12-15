import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync as read } from 'node:fs'
import { decodeRules, parseChange, decodePosition, escrowFor } from '../lib/solana.js'
import { addrs as a } from '../public/product.js'
import { project, DAY, changes, returns, validPlan, validQty } from '../public/model.js'
import { cache } from '../lib/network.js'
import { capture } from '../public/reference.js'
const fixture = (s) => JSON.parse(read(new URL(s, import.meta.url))).result
const rules = fixture('rules.json').value
const wallet = fixture('recheck.json').value[1]
function edit(ac, offset, v) {
  const copy = structuredClone(ac),
    data = Buffer.from(ac.data[0], 'base64')
  data[offset] = v
  copy.data[0] = data.toString('base64')
  return copy
}
test('requires expected programs, mint and paired governor', () => {
  const current = decodeRules(rules)
  assert.equal(current.seconds, 604800)
  assert.equal(current.mintAuthority, null)
  assert.equal(current.freezeAuthority, null)
  assert.equal(current.upgradeAuthority, a.upgrade)
  assert.throws(() => decodeRules([edit(rules[0], 41, 1), ...rules.slice(1)]))
  assert.throws(() => decodeRules([{ ...rules[0], owner: a.mint }, ...rules.slice(1)]))
})
test('historical event has both durations and success logs', () => {
  const tx = fixture('../docs/change.json')
  const c = parseChange(tx)
  assert.equal(c.before.seconds / 86400, 30)
  assert.equal(c.after.seconds / 86400, 7)
  tx.meta.err = 'failed'
  assert.throws(() => parseChange(tx))
})
test('derives the original escrow and rejects mismatched records', async () => {
  const [derived] = await escrowFor(a.wallet)
  assert.equal(derived, a.escrow)
  await assert.rejects(decodePosition(derived, a.holder, a.wallet, [edit(wallet, 8, 0), wallet], 0))
  await assert.rejects(escrowFor('invalid'))
})
test('one failed source can never show as unchanged', () => {
  const now = decodeRules(rules)
  assert.equal(changes(now, null), null)
  assert.deepEqual(changes(now, { ...now, slot: 12 }), [])
  assert.equal(changes(now, { ...now, seconds: 1209600 })[0].k, 'seconds')
  assert.equal(changes(now, { ...now, upgradeAuthority: null })[0].k, 'upgradeAuthority')
})
const start = Date.parse('2026-12-14T06:00Z')
const plan = { qty: 1000, part: 500, due: '2026-12-23', goal: 200, mode: 'full', type: 'custom' }
test('plan uses token units, UTC days, partial and existing request dates', () => {
  const p = (mode, end) => project({ ...plan, mode }, 0.202599, start, 604800, end)
  assert.equal(p('full').days, 2)
  assert.equal(p('partial').floor, 0.4)
  assert.equal(p('partial').amount, 500)
  assert.equal(p('stay').when, null)
  assert.equal(p('full', start + 10 * DAY).days, -1)
  assert.equal(p('full', start + 2 * DAY).when, start + 2 * DAY)
  assert.ok(validPlan(plan))
  assert.ok(!validPlan({ ...plan, mode: 'partial', part: 1100 }))
  for (const n of [0, -1, Infinity, NaN, 0.0000001]) assert.ok(!validQty(n))
})
test('uses daily samples exactly one cooldown apart', () => {
  const x = returns(capture.prices, 7)
  assert.equal(x.length, 83)
  assert.equal(x[0].end - x[0].start, 7 * DAY)
  assert.equal((202.599 * (1 + x.at(-1).r)).toFixed(2), '192.67')
  assert.equal(returns(capture.prices, 130).length, 0)
})
test('shared cache coalesces calls and marks errors explicitly', async () => {
  let calls = 0
  const result = await Promise.all([1, 2, 3].map(() => cache('demo', 1000, async () => ++calls)))
  assert.equal(calls, 1)
  assert.ok(result.every((v) => v.ok))
  assert.equal(
    (
      await cache('bad', 0, async () => {
        throw Error('private-source')
      })
    ).ok,
    false,
  )
})
test('a real SPL custody account matches the captured Jupiter escrow, tampering breaks the match', async () => {
  const { value, context } = fixture('position.json')
  const v = await decodePosition(a.escrow, a.holder, a.wallet, value, context.slot)
  assert.equal(v.end - v.start, 7 * DAY)
  assert.equal(v.held, 755.420185)
  await assert.rejects(
    decodePosition(a.escrow, a.holder, a.wallet, [value[0], edit(value[1], 64, 0)], context.slot),
  )
})

test('the displayed custody example uses the slot of the paired escrow and SPL account read', async () => {
  const { archival } = await import('../public/product.js')
  const { value, context } = fixture('position.json')
  const clock = JSON.parse(read(new URL('position-time.json', import.meta.url)))
  const observed = await decodePosition(a.escrow, a.holder, a.wallet, value, context.slot)
  assert.equal(clock.slot, context.slot)
  assert.deepEqual(archival, { ...observed, at: clock.result * 1000 })
})
