import { base58 } from '@scure/base'
import { isAddress, getProgramDerivedAddress } from '@solana/addresses'
import { rpc, cg, check, cache } from './network.js'
import { nativeScan, assetData, decodeJito, stakeAccount } from './stake.js'
import { position } from './solana.js'
import { addrs as jup, marinade as m, stakeProducts } from '../public/product.js'
const spl = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const ata = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'
const config = { encoding: 'base64', commitment: 'finalized' }
const key = (b, i) => base58.encode(b.subarray(i, i + 32))
function bytes(ac, owner, length) {
  check(ac?.owner === owner && !ac.executable && ac.data?.[1] === 'base64')
  const data = Buffer.from(ac.data[0], 'base64')
  check(data.length >= length)
  return data
}
export async function tokenAccount(owner, mint) {
  const [address] = await getProgramDerivedAddress({
    programAddress: ata,
    seeds: [owner, spl, mint].map((s) => base58.decode(s)),
  })
  return address
}
export function readBalance(account, owner, mint, decimals) {
  if (account === null) return { amount: 0, frozen: false }
  const d = bytes(account, spl, 165)
  check(key(d, 0) === mint && key(d, 32) === owner && [1, 2].includes(d[108]))
  const raw = Number(d.readBigUInt64LE(64))
  check(Number.isSafeInteger(raw))
  return { amount: raw / 10 ** decimals, frozen: d[108] === 2 }
}
async function balances(owner) {
  const keys = await Promise.all([
    tokenAccount(owner, jup.mint),
    tokenAccount(owner, m.mint),
    tokenAccount(owner, stakeProducts.jitosol.mint),
  ])
  const { context, value } = await rpc('getMultipleAccounts', [keys, config])
  check(Number.isSafeInteger(context.slot))
  return {
    slot: context.slot,
    at: Date.now(),
    jup: { ...readBalance(value[0], owner, jup.mint, 6), account: keys[0] },
    jitosol: { ...readBalance(value[2], owner, stakeProducts.jitosol.mint, 9), account: keys[2] },
    msol: { ...readBalance(value[1], owner, m.mint, 9), account: keys[1] },
  }
}
export async function scan(address) {
  if (!isAddress(address)) return { error: 'invalid' }
  const [escrow, tokens, native] = await Promise.allSettled([
    position(address),
    balances(address),
    nativeScan(address),
  ])
  if (native.value?.direct) return { native: native.value, direct: true }
  const j = escrow.status === 'fulfilled' ? escrow.value : null
  // Do not expose a token account controlled by an escrow as a wallet's free balance.
  if (j?.owner && j.owner !== address) return { error: 'escrow', position: j }
  return {
    position: j,
    native: native.value ?? null,
    tokens: tokens.status === 'fulfilled' ? tokens.value : null,
  }
}
// Marinade Finance State layout, @marinade.finance/marinade-ts-sdk 6.1.0.
// Offsets include the eight-byte Anchor discriminator. Q32 SOL per mSOL.
export function decodeMarinade({ value, context }) {
  const s = bytes(value[0], m.program, 613),
    mint = bytes(value[1], spl, 82)
  check(
    s.subarray(0, 8).toString('hex') === 'd8926b5e684bb6b1' &&
      key(s, 8) === m.mint &&
      mint[44] === 9 &&
      mint[45] === 1,
  )
  const rate = Number(s.readBigUInt64LE(512)) / 2 ** 32,
    fee = s.readUInt32LE(609) / 1e6
  check(rate > 0 && rate < 100 && fee <= 1 && s[608] <= 1 && Number.isSafeInteger(context.slot))
  return { rate, fee, paused: !!s[608], slot: context.slot, at: Date.now() }
}
export async function epochInfo() {
  const [clock, samples] = await Promise.all([
    rpc('getEpochInfo', [{ commitment: 'finalized' }]),
    rpc('getRecentPerformanceSamples', [60]),
  ])
  const { epoch, slotIndex, slotsInEpoch } = clock
  check(
    [epoch, slotIndex, slotsInEpoch].every(Number.isSafeInteger) &&
      slotIndex >= 0 &&
      slotIndex < slotsInEpoch &&
      samples.length >= 10,
  )
  const ms =
    (1000 * samples.reduce((a, s) => a + s.samplePeriodSecs, 0)) / samples.reduce((a, s) => a + s.numSlots, 0)
  check(ms > 100 && ms < 2000 && Math.abs(samples[0].slot - clock.absoluteSlot) < 2000)
  return { epoch, slotIndex, slotsInEpoch, ms, at: Date.now() }
}
export async function liquid(id = 'msol') {
  const v = await assetData(id, id === 'msol' ? decodeMarinade : decodeJito, epochInfo)
  if (id === 'msol' && v.quote) v.quote.msol = v.quote.asset
  return v
}
export async function holding(id, address) {
  check(isAddress(address))
  if (id === 'sol') return { holding: await stakeAccount(address) }
  const t = await balances(address)
  return { holding: { ...t[id], slot: t.slot, at: t.at, owner: address } }
}
