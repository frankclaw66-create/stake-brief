import test from 'node:test'
import assert from 'node:assert/strict'
import { archive, jitoReplay, nativeReplay, verifiedReplays } from '../lib/replays.js'
import { archivedEvents } from '../public/replay-data.js'
import { earlyClaim, cooldownExample } from '../public/model.js'

const jitoSample = () =>
  ['jito-init', 'jito-before', 'jito-switch', 'jito-after', 'jito-current'].map(archive)
const nativeSample = () => ['feature', 'schedule', 'activation-block', 'stake-history'].map(archive)

test('displayed events match the decoded evidence and correct UTC dates', () => {
  assert.deepEqual(archivedEvents, verifiedReplays)
  assert.equal(new Date(verifiedReplays.jitosol.at).toISOString(), '2025-01-31T17:31:06.000Z')
  assert.equal(new Date(verifiedReplays.sol.at).toISOString(), '2024-01-25T19:19:15.000Z')
  assert.equal(verifiedReplays.sol.epoch, 565)
})
test('Jito setup, pool switch and both deposit destinations must agree', () => {
  const x = jitoSample()
  assert.equal(jitoReplay(...x).seconds, 36000)
  const wrong = jitoSample()
  wrong[2].transaction.message.accountKeys[3] = '11111111111111111111111111111111'
  assert.throws(() => jitoReplay(...wrong))
  const failed = jitoSample()
  failed[2].meta.err = 'failed'
  assert.throws(() => jitoReplay(...failed))
  x[3].meta.postTokenBalances.find((b) => b.accountIndex === 5).owner = '11111111111111111111111111111111'
  assert.throws(() => jitoReplay(...x))
})
test('Jito early delivery costs decline and stop at the end of the hold', () => {
  const c = verifiedReplays.jitosol
  for (const [h, fee] of [
    [0, 1],
    [5, 0.5],
    [10, 0],
    [12, 0],
  ]) {
    const r = earlyClaim(10, h, c)
    assert.equal(r.fee, fee)
    assert.equal(r.received, 10 - fee)
  }
  assert.equal(earlyClaim(0, 5, c), null)
  assert.equal(earlyClaim(10, -1, c), null)
})
test('Solana replay checks feature activation and history ownership', () => {
  const x = nativeSample()
  x[0].value.data[0] = 'AAAAAAAAAAAA'
  assert.throws(() => nativeReplay(...x))
  const y = nativeSample()
  y[3].value.owner = '11111111111111111111111111111111'
  assert.throws(() => nativeReplay(...y))
})
test('recorded demand fits both rates, heavy demand is hypothetical', () => {
  const real = cooldownExample(10, 'observed', verifiedReplays.sol)
  assert.equal(real.before, 10)
  assert.equal(real.after, 10)
  assert.equal(real.remaining, 0)
  assert.equal((100 * real.demand).toFixed(3), '0.261')
  const heavy = cooldownExample(10, 'stress', verifiedReplays.sol)
  assert.equal(heavy.before, 10)
  assert.ok(Math.abs(heavy.after - 4.5) < 1e-9)
  assert.ok(Math.abs(heavy.remaining - 5.5) < 1e-9)
  assert.equal(cooldownExample(10, 'other', verifiedReplays.sol), null)
})
