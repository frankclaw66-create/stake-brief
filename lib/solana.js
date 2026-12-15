import { createHash } from 'node:crypto'
import { base58 } from '@scure/base'
import { isAddress, getProgramDerivedAddress } from '@solana/addresses'
import { rpc, check } from './network.js'
import { addrs as a } from '../public/product.js'
const token = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const loader = 'BPFLoaderUpgradeab1e11111111111111111111111'
const gov = 'GovaE4iu227srtG2s3tZzB4RmWBzw8sTwrCLZz7kN7rY'
const k = (d, i) => base58.encode(d.subarray(i, i + 32))
const num = (d, i) => {
  let v = Number(d.readBigUInt64LE(i))
  check(Number.isSafeInteger(v))
  return v
}
const tag = (t) => createHash('sha256').update(t).digest().subarray(0, 8)
function decode(ac, owner, type, len) {
  check(ac?.owner === owner && ac.data?.[1] === 'base64')
  const b = Buffer.from(ac.data[0], 'base64')
  check(b.length >= len && (!type || b.subarray(0, 8).equals(tag('account:' + type))))
  return b
}
function params(b, i) {
  return { multiplier: b[i], minimum: num(b, i + 1), seconds: num(b, i + 9), threshold: num(b, i + 17) }
}
export function decodeRules(values) {
  const [locker, governor, program, mint, meta] = values
  const l = decode(locker, a.program, 'Locker', 146)
  const g = decode(governor, gov, 'Governor', 113)
  const p = decode(program, loader, null, 36)
  const m = decode(mint, token, null, 82)
  const u = decode(meta, loader, null, 45)
  check(k(l, 41) === a.mint && k(l, 89) === a.governor && k(g, 49) === a.locker)
  check(
    program.executable &&
      p.readUInt32LE(0) === 2 &&
      k(p, 4) === a.data &&
      u.readUInt32LE(0) === 3 &&
      u[12] <= 1,
  )
  check(m[44] === 6 && m[45] === 1 && m.readUInt32LE(0) <= 1 && m.readUInt32LE(46) <= 1)
  const rules = params(l, 121)
  check(rules.seconds >= rules.minimum && rules.seconds > 0 && rules.seconds <= 10 * 365 * 86400)
  return {
    ...rules,
    mintAuthority: m.readUInt32LE(0) ? k(m, 4) : null,
    freezeAuthority: m.readUInt32LE(46) ? k(m, 50) : null,
    upgradeAuthority: u[12] ? k(u, 13) : null,
    deploySlot: num(u, 4),
  }
}
let previous
const config = { commitment: 'finalized', encoding: 'base64' }
export async function rules() {
  const { context, value } = await rpc('getMultipleAccounts', [
    [a.locker, a.governor, a.program, a.mint, a.data],
    { ...config, dataSlice: { offset: 0, length: 160 } },
  ])
  const current = { ...decodeRules(value), slot: context.slot, at: Date.now() }
  check(Number.isSafeInteger(current.slot) && (!previous || previous.slot <= current.slot))
  const result = { ...current, prior: previous && previous.slot !== current.slot ? previous : null }
  previous = current
  return result
}
export function parseChange(tx) {
  check(tx?.meta?.err === null && tx.meta.logMessages.includes('Program ' + a.program + ' success'))
  const event = tx.meta.logMessages
    .filter((l) => l.startsWith('Program data: '))
    .map((l) => Buffer.from(l.slice(14), 'base64'))
    .find((b) => b.subarray(0, 8).equals(tag('event:LockerSetParamsEvent')))
  check(event && k(event, 8) === a.locker && tx.slot === 382304357)
  const before = params(event, 40),
    after = params(event, 65)
  check(before.seconds === 2592000 && after.seconds === 604800)
  return { before, after, signature: tx.transaction.signatures[0], at: tx.blockTime * 1000, slot: tx.slot }
}
export async function escrowFor(wallet) {
  check(isAddress(wallet))
  return getProgramDerivedAddress({
    programAddress: a.program,
    seeds: ['Escrow', base58.decode(a.locker), base58.decode(wallet)],
  })
}
export async function decodePosition(escrow, holder, owner, accounts, slot) {
  const [expected, bump] = await escrowFor(owner)
  const e = decode(accounts[0], a.program, 'Escrow', 170)
  const h = decode(accounts[1], token, null, 165)
  check(
    escrow === expected &&
      k(e, 40) === owner &&
      k(e, 8) === a.locker &&
      e[72] === bump &&
      k(e, 73) === holder,
  )
  check(k(h, 0) === a.mint && k(h, 32) === escrow && [1, 2].includes(h[108]) && e[161] <= 1)
  const raw = num(e, 105),
    part = num(e, 162),
    held = num(h, 64)
  const start = num(e, 113) * 1000,
    end = num(e, 121) * 1000
  check(held === raw + part && end < 8640000000000000 && start < 8640000000000000)
  return {
    owner,
    escrow,
    holder,
    qty: raw / 1e6,
    partial: part / 1e6,
    held: held / 1e6,
    locked: !!e[161],
    start,
    end,
    frozen: h[108] === 2,
    slot,
    at: Date.now(),
  }
}
export async function position(input) {
  if (!isAddress(input)) return { error: 'invalid' }
  // Accept public wallets and Jupiter escrow addresses. Never infer ownership from a ticker.
  const [derived] = await escrowFor(input)
  const {
    value: [given, found],
  } = await rpc('getMultipleAccounts', [[input, derived], config])
  const direct =
    given?.owner === a.program &&
    Buffer.from(given.data[0], 'base64').subarray(0, 8).equals(tag('account:Escrow'))
  if (!found && !direct) return { error: 'missing' }
  const first = decode(direct ? given : found, a.program, 'Escrow', 170)
  const escrow = direct ? input : derived,
    owner = direct ? k(first, 40) : input,
    holder = k(first, 73)
  const { value, context } = await rpc('getMultipleAccounts', [[escrow, holder], config])
  return decodePosition(escrow, holder, owner, value, context.slot)
}
