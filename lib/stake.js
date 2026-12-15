import { verifiedReplays } from './replays.js'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { isAddress } from '@solana/addresses'
import { base58 } from '@scure/base'
import { stakeProducts as products } from '../public/product.js'
import { cache, check, rpc, cg } from './network.js'
import { history, allPrices } from './markets.js'
const spl = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const loader = 'BPFLoaderUpgradeab1e11111111111111111111111'
const key = (b, n) => base58.encode(b.subarray(n, n + 32))
const config = { commitment: 'finalized', encoding: 'base64' }
function bytes(ac, program, n) {
  check(ac?.owner === program && ac.data[1] === 'base64')
  const b = Buffer.from(ac.data[0], 'base64')
  check(b.length >= n)
  return b
}
export function decodeChange(tx) {
  const m = products.msol,
    logs = tx.meta.logMessages
  check(
    !tx.meta.err &&
      tx.slot === 397952453 &&
      logs.includes('Program ' + m.program + ' success') &&
      logs.includes('Program log: Instruction: ConfigMarinade'),
  )
  const b = Buffer.from(logs.find((l) => l.startsWith('Program data: ')).slice(14), 'base64')
  check(
    b
      .subarray(0, 8)
      .equals(createHash('sha256').update('event:ConfigMarinadeEvent').digest().subarray(0, 8)) &&
      key(b, 8) === m.state,
  )
  // This event has eight absent optional fields before delayedUnstakeFeeChange.
  check(b.subarray(40, 48).every((n) => n === 0) && b[48] === 1)
  const before = b.readUInt32LE(49) / 1e6,
    after = b.readUInt32LE(53) / 1e6
  check(before === 0.001 && after === 0.002)
  return { before, after, at: tx.blockTime * 1000, slot: tx.slot, signature: tx.transaction.signatures[0] }
}
const change = decodeChange(
  JSON.parse(readFileSync(new URL('../docs/data/marinade-change.json', import.meta.url))),
)
// SPL StakePoolLayout. The delayed exit withdraws stake, so read stakeWithdrawalFee.
export function decodeJito({ context, value }) {
  const j = products.jitosol,
    b = bytes(value[0], j.program, 381),
    m = bytes(value[1], spl, 82)
  check(
    b[0] === 1 &&
      key(b, 162) === j.mint &&
      key(b, 226) === spl &&
      m[44] === 9 &&
      m[45] === 1 &&
      Number.isSafeInteger(context.slot),
  )
  const amount = b.readBigUInt64LE(258),
    supply = b.readBigUInt64LE(266),
    epoch = Number(b.readBigUInt64LE(274))
  check(amount > 0n && supply > 0n && Number.isSafeInteger(epoch))
  let offset = 346
  function skip(max, len) {
    const tag = b[offset++]
    check(tag <= max)
    if (tag) offset += len
  }
  skip(2, 16)
  skip(1, 32)
  skip(1, 32)
  offset += 16
  const denom = b.readBigUInt64LE(offset),
    num = b.readBigUInt64LE(offset + 8)
  check(num <= denom)
  const fee = denom ? Number(num) / Number(denom) : 0
  return {
    rate: Number(amount) / Number(supply),
    fee,
    epoch,
    admin: key(b, 1),
    slot: context.slot,
    at: Date.now(),
  }
}
export function permissions(value, id) {
  const p = products[id]
  const mint = bytes(value[1], spl, 82),
    prog = bytes(value[2], loader, 36),
    meta = bytes(value[3], loader, 45)
  check(
    value[2].executable &&
      prog.readUInt32LE(0) === 2 &&
      key(prog, 4) === p.programData &&
      meta.readUInt32LE(0) === 3 &&
      meta[12] <= 1,
  )
  function authority(i) {
    const enabled = mint.readUInt32LE(i)
    check(enabled <= 1)
    return enabled ? key(mint, i + 4) : null
  }
  const result = {
    mintAuthority: authority(0),
    freezeAuthority: authority(46),
    upgrade: meta[12] ? key(meta, 13) : null,
    deployed: Number(meta.readBigUInt64LE(4)),
  }
  if (id === 'msol') {
    const s = bytes(value[0], p.program, 613)
    Object.assign(result, {
      admin: key(s, 40),
      pauseAuthority: key(s, 576),
      rewardFee: s.readUInt32LE(146) / 10000,
    })
  }
  return result
}
const previous = {}
export async function readPool(id, decode) {
  const p = products[id]
  const accounts = await rpc('getMultipleAccounts', [
    [p.state, p.mint, p.program, p.programData],
    { ...config, dataSlice: { offset: 0, length: 613 } },
  ])
  const data = { ...decode(accounts), ...permissions(accounts.value, id) }
  const prior = previous[id]
  check(!prior || data.slot >= prior.slot)
  previous[id] = data
  return { ...data, prior: prior && prior.slot < data.slot ? prior : null }
}
export async function checkID(p) {
  const x = await cg(
    'coins/' +
      p.id +
      '?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false',
  )
  check(
    x.id === p.id &&
      x.symbol.toLowerCase() === p.unit.toLowerCase() &&
      (!p.mint || x.platforms.solana === p.mint),
  )
  return true
}
function tick(x) {
  return x && Number.isFinite(x.usd) && x.usd > 0 && Math.abs(Date.now() - x.last_updated_at * 1000) < 900000
}
export async function assetData(id, decode, epochInfo) {
  const p = products[id]
  const [pool, clock, identity, prices, days] = await Promise.all([
    id === 'sol' ? Promise.resolve({}) : cache(id + '-state', 60000, () => readPool(id, decode)),
    cache('epoch', 60000, epochInfo),
    cache(id + '-identity', 86400000, () => checkID(p)),
    cache('ticks', 90000, allPrices),
    cache(id + '-history', 1800000, () => history(p.id)),
  ])
  const asset = prices.data?.[p.id],
    sol = prices.data?.solana
  const quote =
    identity.ok && tick(asset) && tick(sol)
      ? {
          asset: asset.usd,
          sol: sol.usd,
          at: asset.last_updated_at * 1000,
          solAt: sol.last_updated_at * 1000,
        }
      : null
  return {
    pool: pool.data ?? null,
    clock: clock.data ?? null,
    verified: identity.ok,
    quote,
    history: identity.ok ? days.data : null,
    change: id === 'msol' ? change : verifiedReplays[id],
  }
}
// Stake accounts use the StakeStateV2 variant followed by Meta. Withdraw authority is at byte 44.
export function nativeAccount(address, ac, context, owner) {
  const b = bytes(ac, products.sol.program, 200),
    type = b.readUInt32LE(0)
  check(isAddress(address) && [1, 2].includes(type) && !ac.executable && Number.isSafeInteger(context.slot))
  const withdrawer = key(b, 44),
    staker = key(b, 12)
  check(!owner || withdrawer === owner)
  const epoch = (n) => {
    const x = b.readBigUInt64LE(n)
    if (x === 18446744073709551615n) return null
    check(Number.isSafeInteger(Number(x)))
    return Number(x)
  }
  const delegated = type === 2
  const raw = delegated ? Number(b.readBigUInt64LE(156)) : ac.lamports - Number(b.readBigUInt64LE(4))
  check(Number.isSafeInteger(raw) && raw >= 0 && raw <= ac.lamports)
  const unlock = Number(b.readBigInt64LE(76)) * 1000
  check(Number.isSafeInteger(unlock) && Math.abs(unlock) < 8.64e15)
  return {
    account: address,
    owner: withdrawer,
    staker,
    amount: raw / 1e9,
    delegated,
    vote: delegated ? key(b, 124) : null,
    activated: delegated ? epoch(164) : null,
    deactivated: delegated ? epoch(172) : null,
    unlock,
    lockEpoch: epoch(84),
    slot: context.slot,
    at: Date.now(),
  }
}
export async function stakeAccount(address) {
  check(isAddress(address))
  const { value, context } = await rpc('getAccountInfo', [
    address,
    { ...config, dataSlice: { offset: 0, length: 200 } },
  ])
  if (value?.owner !== products.sol.program) return null
  return nativeAccount(address, value, context)
}
export async function nativeScan(address) {
  const direct = await stakeAccount(address)
  if (direct) return { accounts: [direct], direct: true, slot: direct.slot }
  const { value, context } = await rpc(
    'getProgramAccounts',
    [
      products.sol.program,
      {
        ...config,
        withContext: true,
        filters: [{ dataSize: 200 }, { memcmp: { offset: 44, bytes: address } }],
      },
    ],
    true,
  )
  check(Array.isArray(value) && Number.isSafeInteger(context.slot))
  const active = value.filter(
    (item) => item.account.lamports > 0 && Buffer.from(item.account.data[0], 'base64').readUInt32LE(0) !== 0,
  )
  return {
    accounts: active.slice(0, 50).map((item) => nativeAccount(item.pubkey, item.account, context, address)),
    count: active.length,
    slot: context.slot,
  }
}
