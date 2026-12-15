import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodeChange, decodeJito, nativeAccount } from '../lib/stake.js'
import { stakeTiming, policyChanges, replayFee } from '../public/model.js'

const load = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url)))
test('archived Marinade event ties the old and new delayed fees to a successful config change', () => {
  const tx = load('../docs/data/marinade-change.json')
  const change = decodeChange(tx)
  assert.equal(change.before, 0.001)
  assert.equal(change.after, 0.002)
  assert.equal(new Date(change.at).toISOString(), '2026-02-04T07:01:31.000Z')
  assert.deepEqual(replayFee(10, 1.4, change), { before: 0.014, after: 0.028, difference: 0.014 })
  tx.meta.err = 'failure'
  assert.throws(() => decodeChange(tx))
})
test('SPL pool decoder reads stake withdrawal fee and refuses the wrong mint', () => {
  const sample = load('jito.json')
  const pool = decodeJito(sample)
  assert.equal(pool.fee, 0.001)
  assert.ok(pool.rate > 1.31 && pool.rate < 1.32)
  let b = Buffer.from(sample.value[0].data[0], 'base64')
  b[162] ^= 1
  sample.value[0].data[0] = b.toString('base64')
  assert.throws(() => decodeJito(sample))
})
test('native stake requires the expected program and withdrawal authority', () => {
  const { address, value, context } = load('delegation.json')
  const h = nativeAccount(address, value, context)
  assert.equal(h.owner, '6iQKfEyhr3bZMotVkW6beNZz5CPAkiwvgV2CTje9pVSS')
  assert.equal(h.vote, 'BDn3HiXMTym7ZQofWFxDb7ZGQX6GomQzJYKfytTAqd5g')
  assert.equal(h.activated, 366)
  assert.equal(h.deactivated, null)
  assert.ok(h.amount > 0)
  assert.throws(() => nativeAccount(address, value, context, address))
  assert.throws(() => nativeAccount(address, { ...value, owner: address }, context))
})
test('locks and historical deactivations do not yield a guaranteed claim date', () => {
  const clock = { at: 1000, ms: 200, epoch: 1114, slotIndex: 420000, slotsInEpoch: 432000 }
  assert.equal(stakeTiming('msol', clock, null, 1000).epoch, 1116)
  assert.equal(stakeTiming('jitosol', clock, null, 1000).epoch, 1115)
  const act = (h) => stakeTiming('sol', clock, { delegated: true, deactivated: null, ...h }, 1000)
  assert.equal(act({ lockEpoch: 1115 }).locked, true)
  assert.equal(act({ unlock: 2000 }).at, null)
  assert.equal(act({ deactivated: 1100 }).verify, true)
  assert.equal(act({ delegated: false }).idle, true)
  assert.equal(stakeTiming('sol', clock, null, 500000), null)
})
test('rate movements are distinct from fees, permissions and missing checks', () => {
  const x = { fee: 0.002, rate: 1.39, slot: 100, paused: false, admin: 'abc' }
  const y = { ...x, slot: 101, rate: 1.41 }
  assert.deepEqual(policyChanges(x, y), [])
  assert.equal(policyChanges(x, null), null)
  assert.equal(policyChanges(x, { ...x }), null)
  assert.equal(policyChanges(x, { slot: 102, fee: 0.002 }), null)
  assert.deepEqual(
    policyChanges(x, { ...y, fee: 0.003, paused: true }).map((x) => x.k),
    ['fee', 'paused'],
  )
  assert.equal(policyChanges(x, { ...y, admin: 'a' })[0].k, 'admin')
})
