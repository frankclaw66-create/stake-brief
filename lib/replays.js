import { readFileSync } from 'node:fs'
import { base58 } from '@scure/base'
import { check } from './network.js'
import { stakeProducts } from '../public/product.js'

const j = stakeProducts.jitosol
const interceptor = '5TAiuAh3YGDbwjEruC1ZpXTJWdNDS7Ur7VeqNNiHMmGV'
const authority = '6hg6RMfjn3QSW6MdjH2Dg3dhF9XsVEE8CQXhjYwkRCiK'
const original = '74opVa3v51hUmTrsZn8YusZw4fXB16vGQY4WYHt9UegR'
const key = (bytes, i) => base58.encode(bytes.subarray(i, i + 32))
export const archive = (name) =>
  JSON.parse(readFileSync(new URL('../docs/data/replays/' + name + '.json', import.meta.url)))
function instruction(tx, program, discriminator, slot) {
  const msg = tx.transaction.message
  check(
    tx.slot === slot &&
      tx.meta.err === null &&
      tx.meta.logMessages.includes('Program ' + program + ' success'),
  )
  const keys = [...msg.accountKeys, ...tx.meta.loadedAddresses.writable, ...tx.meta.loadedAddresses.readonly]
  const list = [...msg.instructions, ...tx.meta.innerInstructions.flatMap((v) => v.instructions)]
  const candidates = list.filter(
    (ix) => keys[ix.programIdIndex] === program && base58.decode(ix.data)[0] === discriminator,
  )
  check(candidates.length === 1)
  const ix = candidates[0]
  return {
    accounts: ix.accounts.map((i) => keys[i]),
    bytes: Buffer.from(base58.decode(ix.data)),
    indexes: ix.accounts,
  }
}
function deposit(tx, slot, auth) {
  const { accounts, indexes } = instruction(tx, j.program, 9, slot)
  check(accounts[0] === j.state && accounts[2] === auth && accounts[10] === j.mint)
  const owner = auth === original ? tx.transaction.message.accountKeys[0] : authority
  const destination = tx.meta.postTokenBalances.find(
    (v) => v.accountIndex === indexes[7] && v.mint === j.mint,
  )
  check(destination?.owner === owner && BigInt(destination.uiTokenAmount.amount) > 0n)
  return accounts[7]
}
const reference = (tx) => ({
  signature: tx.transaction.signatures[0],
  at: tx.blockTime * 1000,
  slot: tx.slot,
})
export function jitoReplay(init, before, change, after, record) {
  const setup = instruction(init, interceptor, 0, 317235282)
  check(
    setup.accounts[1] === authority &&
      setup.accounts[5] === j.state &&
      setup.accounts[6] === j.mint &&
      setup.bytes.length === 45,
  )
  const seconds = Number(setup.bytes.readBigUInt64LE(33)),
    bps = setup.bytes.readUInt32LE(41)
  const sw = instruction(change, j.program, 15, 317603848)
  check(sw.bytes.toString('hex') === '0f00' && sw.accounts[0] === j.state && sw.accounts[2] === authority)
  check(
    init.blockTime < before.blockTime &&
      before.blockTime < change.blockTime &&
      change.blockTime < after.blockTime,
  )
  deposit(before, 317600815, original)
  const vault = deposit(after, 317604447, authority)
  check(
    after.transaction.message.instructions.some(
      (ix) => after.transaction.message.accountKeys[ix.programIdIndex] === interceptor,
    ),
  )
  const [pool, config] = record.value
  check(pool.owner === j.program && config.owner === interceptor && record.context.slot > after.slot)
  const p = Buffer.from(pool.data[0], 'base64'),
    b = Buffer.from(config.data[0], 'base64')
  check(
    key(p, 162) === j.mint &&
      key(p, 65) === authority &&
      key(b, 40) === j.state &&
      key(b, 72) === j.mint &&
      key(b, 136) === vault,
  )
  check(
    seconds === 36000 &&
      bps === 1000 &&
      Number(b.readBigUInt64LE(200)) === seconds &&
      b.readUInt32LE(208) === bps,
  )
  return {
    kind: 'deposit',
    ...reference(change),
    before: reference(before),
    after: reference(after),
    setup: reference(init),
    seconds,
    bps,
    authority,
    configSlot: record.context.slot,
  }
}
export function nativeReplay(feature, schedule, block, history) {
  check(
    feature.value.owner === 'Feature111111111111111111111111111111111111' &&
      feature.value.data[1] === 'base64',
  )
  const f = Buffer.from(feature.value.data[0], 'base64')
  check(f.length === 9 && f[0] === 1)
  const slot = Number(f.readBigUInt64LE(1))
  check(slot === 244080000 && block.parentSlot === slot - 1 && block.blockTime === 1706210355)
  check(
    schedule.firstNormalSlot === 0 &&
      schedule.firstNormalEpoch === 0 &&
      schedule.slotsPerEpoch === 432000 &&
      slot % schedule.slotsPerEpoch === 0,
  )
  // Rates are the defaults before and after reduce_stake_warmup_cooldown in the Solana SDK.
  // The feature account records the slot. It does not store the rates.
  check(
    history.value.owner === 'Sysvar1111111111111111111111111111111111111' &&
      history.value.data[1] === 'base64',
  )
  const h = Buffer.from(history.value.data[0], 'base64')
  check(h.length === 8 + 32 * Number(h.readBigUInt64LE(0)))
  const observedEpoch = Number(h.readBigUInt64LE(8))
  const effective = h.readBigUInt64LE(16),
    deactivating = h.readBigUInt64LE(32)
  check(
    observedEpoch === 1113 &&
      history.context.slot > slot &&
      effective > 0n &&
      deactivating > 0n &&
      deactivating <= effective,
  )
  return {
    kind: 'network',
    feature: 'GwtDQBghCTBgmX2cpEGNPxTEBUTQRaDMGTr5qychdGMj',
    slot,
    at: block.blockTime * 1000,
    epoch: slot / schedule.slotsPerEpoch,
    before: 0.25,
    after: 0.09,
    observedEpoch,
    effective: String(effective),
    deactivating: String(deactivating),
    observedSlot: history.context.slot,
  }
}
export const verifiedReplays = {
  jitosol: jitoReplay(
    ...['jito-init', 'jito-before', 'jito-switch', 'jito-after', 'jito-current'].map(archive),
  ),
  sol: nativeReplay(...['feature', 'schedule', 'activation-block', 'stake-history'].map(archive)),
}
