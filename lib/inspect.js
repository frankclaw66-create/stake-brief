import { isAddress } from '@solana/addresses'
import { base58 } from '@scure/base'
import { rpc, cg, check, cache } from './network.js'
import { allPrices } from './markets.js'
import { nativeAccount } from './stake.js'
import { stakeProducts } from '../public/product.js'
import { daos } from '../public/daos.js'

export const system = '11111111111111111111111111111111'
export const tokenPrograms = [
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
]
const upgradeLoader = 'BPFLoaderUpgradeab1e11111111111111111111111'
const config = { commitment: 'finalized', encoding: 'base64', dataSlice: { offset: 0, length: 200 } }
const parsed = { commitment: 'finalized', encoding: 'jsonParsed' }
const key = (b, i) => base58.encode(b.subarray(i, i + 32))
const opt = async (f) => {
  try {
    return await f()
  } catch {
    return null
  }
}
const uint = (n) => Number.isSafeInteger(n) && n >= 0
const addr = (s) => typeof s === 'string' && isAddress(s)
const quantity = (n) => typeof n === 'string' && /^\d{1,20}$/.test(n)
const validToken = (t) => quantity(t?.amount) && uint(t.decimals) && t.decimals <= 255
const clean = (s) =>
  typeof s === 'string'
    ? s
        .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
        .trim()
        .slice(0, 64)
    : ''
const symbols = new Map([
  ...daos.map((d) => [d.mint, d.symbol]),
  ...[stakeProducts.msol, stakeProducts.jitosol].map((p) => [p.mint, p.unit]),
])
const label = (mint) => symbols.get(mint) || null
function programData(b) {
  check(b.length >= 45 && b.readUInt32LE(0) === 3 && b[12] <= 1)
  const slot = Number(b.readBigUInt64LE(4))
  check(uint(slot))
  return { deployed: slot, authority: b[12] === 1 ? key(b, 13) : null }
}
// Both token programs share the fixed, extension-free Mint layout.
// https://github.com/solana-program/token/blob/main/interface/src/state.rs
function baseMint(b, address) {
  if (b.length !== 82 || b[45] !== 1 || b.readUInt32LE(0) > 1 || b.readUInt32LE(46) > 1) return {}
  return {
    kind: 'mint',
    mint: address,
    extensions: [],
    decimals: b[44],
    supply: b.readBigUInt64LE(36).toString(),
    mintAuthority: b.readUInt32LE(0) ? key(b, 4) : null,
    freezeAuthority: b.readUInt32LE(46) ? key(b, 50) : null,
  }
}
export function classify(address, { value: v, context }) {
  check(addr(address) && uint(context?.slot))
  const record = { address, slot: context.slot, at: Date.now() }
  if (v === null) return { ...record, kind: 'missing' }
  check(
    addr(v?.owner) &&
      typeof v.executable === 'boolean' &&
      uint(v.space) &&
      uint(v.lamports) &&
      v.data?.[1] === 'base64',
  )
  const b = Buffer.from(v.data[0], 'base64')
  check(b.length === Math.min(v.space, 200))
  const out = {
    ...record,
    program: v.owner,
    executable: v.executable,
    space: v.space,
    lamports: v.lamports,
    kind: 'data',
  }
  if (v.executable) {
    out.kind = 'program'
    if (v.owner === upgradeLoader && b.length === 36 && b.readUInt32LE(0) === 2) out.link = key(b, 4)
  } else if (v.owner === system) {
    out.kind = v.space === 0 ? 'system' : 'systemData'
  } else if (tokenPrograms.includes(v.owner)) {
    out.kind = 'tokenData'
    Object.assign(out, baseMint(b, address))
  } else if (v.owner === upgradeLoader && b.length >= 45 && b.readUInt32LE(0) === 3) {
    out.kind = 'programData'
    out.upgrade = programData(b)
  } else if (v.owner === stakeProducts.sol.program && v.space === 200 && [1, 2].includes(b.readUInt32LE(0))) {
    out.stake = nativeAccount(address, v, context)
    out.kind = 'stake'
  }
  return out
}
function authority(a) {
  check(a === null || addr(a))
  return a
}
export function tokenDetails(record, { value, context }) {
  check(
    value?.owner === record.program && !value.executable && context.slot >= record.slot && uint(context.slot),
  )
  const { type, info } = value.data?.parsed || {}
  const ext = Array.isArray(info?.extensions) ? info.extensions : []
  const extensions = ext
    .map((e) => clean(e.extension))
    .filter(Boolean)
    .slice(0, 32)
  const common = { extensions, tokenSlot: context.slot }
  if (type === 'mint') {
    check(info.isInitialized === true && quantity(info.supply) && uint(info.decimals) && info.decimals <= 255)
    const metadata = ext.find((e) => e.extension === 'tokenMetadata')?.state
    return {
      ...common,
      kind: 'mint',
      mint: record.address,
      supply: info.supply,
      decimals: info.decimals,
      mintAuthority: authority(info.mintAuthority),
      freezeAuthority: authority(info.freezeAuthority),
      metadata: metadata?.mint === record.address ? clean(metadata.name) : null,
    }
  }
  if (type === 'account') {
    check(
      addr(info.mint) &&
        addr(info.owner) &&
        validToken(info.tokenAmount) &&
        ['initialized', 'frozen'].includes(info.state),
    )
    return {
      ...common,
      kind: 'token',
      mint: info.mint,
      holder: info.owner,
      raw: info.tokenAmount.amount,
      decimals: info.tokenAmount.decimals,
      frozen: info.state === 'frozen',
      delegate: authority(info.delegate ?? null),
      closeAuthority: authority(info.closeAuthority ?? null),
    }
  }
  if (
    type === 'multisig' &&
    info.isInitialized === true &&
    uint(info.numRequiredSigners) &&
    uint(info.numValidSigners) &&
    info.numRequiredSigners <= info.numValidSigners
  )
    return { ...common, kind: 'multisig', required: info.numRequiredSigners, signers: info.numValidSigners }
  return {}
}
function price(usd, at, now = Date.now()) {
  return Number.isFinite(usd) && usd > 0 && Number.isFinite(at) && now - at < 900000 && at <= now + 60000
    ? { usd, at }
    : null
}
export function marketDetails(mint, data) {
  check(
    data?.platforms?.solana === mint && typeof data.id === 'string' && /^[a-z0-9_-]{1,100}$/.test(data.id),
  )
  const m = data.market_data
  return {
    id: data.id,
    name: clean(data.name),
    symbol: clean(data.symbol).toUpperCase(),
    quote: price(m?.current_price?.usd, Date.parse(m?.last_updated)),
    change: Number.isFinite(m?.price_change_percentage_24h) ? m.price_change_percentage_24h : null,
  }
}
async function mintMarket(mint) {
  const data = await cg(
    'coins/solana/contract/' +
      mint +
      '?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false',
  )
  return marketDetails(mint, data)
}
export function collectHoldings(address, sets) {
  const tokens = new Map()
  let incomplete = false
  const slots = []
  for (const [i, block] of sets.entries()) {
    if (!Array.isArray(block?.value) || !uint(block.context?.slot)) {
      incomplete = true
      continue
    }
    slots.push(block.context.slot)
    for (const { account } of block.value) {
      const parsed = account?.data?.parsed
      const { owner, mint, tokenAmount: t, state } = parsed?.info || {}
      if (
        account?.owner !== tokenPrograms[i] ||
        parsed?.type !== 'account' ||
        !addr(mint) ||
        owner !== address ||
        !validToken(t) ||
        !['initialized', 'frozen'].includes(state)
      ) {
        incomplete = true
        continue
      }
      if (BigInt(t.amount) === 0n) continue
      const row = tokens.get(mint) || {
        mint,
        symbol: label(mint),
        raw: '0',
        decimals: t.decimals,
        frozen: false,
      }
      if (row.decimals !== t.decimals) {
        incomplete = true
        continue
      }
      row.raw = (BigInt(row.raw) + BigInt(t.amount)).toString()
      row.frozen ||= state === 'frozen'
      tokens.set(mint, row)
    }
  }
  const list = [...tokens.values()].sort(
    (a, b) => Number(!!b.symbol) - Number(!!a.symbol) || a.mint.localeCompare(b.mint),
  )
  return { incomplete, slots, count: list.length, rows: list.slice(0, 20) }
}
async function walletBalances(address) {
  const sets = await Promise.all(
    tokenPrograms.map((programId) =>
      opt(() => rpc('getTokenAccountsByOwner', [address, { programId }, parsed], true)),
    ),
  )
  const wallet = collectHoldings(address, sets)
  if (wallet.rows.length) {
    const prices = await opt(() =>
      cg(
        'simple/token_price/solana?contract_addresses=' +
          wallet.rows.map((r) => r.mint).join(',') +
          '&vs_currencies=usd&include_last_updated_at=true',
      ),
    )
    for (const row of wallet.rows) {
      const p = prices?.[row.mint]
      row.quote = price(p?.usd, p?.last_updated_at * 1000)
    }
    const amount = (r) => r.quote?.usd * (Number(r.raw) / 10 ** r.decimals) || 0
    wallet.rows.sort((a, b) => amount(b) - amount(a))
  }
  return wallet
}
async function activity(address) {
  const rows = await rpc('getSignaturesForAddress', [address, { limit: 3, commitment: 'finalized' }])
  check(Array.isArray(rows))
  return rows.slice(0, 3).map((r) => {
    check(
      uint(r.slot) && typeof r.signature === 'string' && /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(r.signature),
    )
    return {
      signature: r.signature,
      slot: r.slot,
      at: uint(r.blockTime) ? r.blockTime * 1000 : null,
      failed: r.err !== null,
    }
  })
}
// A load-balanced node may lag the first finalized read. Never accept an older slot.
async function follow(address, options, slot) {
  const params = [address, { ...options, minContextSlot: slot }]
  try {
    return await rpc('getAccountInfo', params)
  } catch (e) {
    if (e.status !== -32016) throw e
    await new Promise((resolve) => setTimeout(resolve, 420))
    return rpc('getAccountInfo', params)
  }
}
export async function inspect(address) {
  if (!addr(address)) return { error: 'invalid' }
  const record = classify(address, await rpc('getAccountInfo', [address, config]))
  await Promise.all([
    opt(async () => {
      record.activity = await activity(address)
    }),
    opt(async () => {
      if (record.kind === 'tokenData') {
        const info = await follow(address, parsed, record.slot)
        Object.assign(record, tokenDetails(record, info))
      }
      if (record.mint) {
        record.symbol = label(record.mint)
        record.market = await opt(() => mintMarket(record.mint))
      }
      if (record.link) {
        const next = await follow(record.link, config, record.slot)
        check(
          next.context.slot >= record.slot &&
            next.value?.owner === upgradeLoader &&
            !next.value.executable &&
            next.value.data?.[1] === 'base64',
        )
        record.upgrade = {
          ...programData(Buffer.from(next.value.data[0], 'base64')),
          slot: next.context.slot,
        }
      }
    }),
    opt(async () => {
      if (['system', 'missing'].includes(record.kind)) record.wallet = await walletBalances(address)
    }),
    opt(async () => {
      if (['system', 'stake'].includes(record.kind)) {
        const p = (await cache('ticks', 90000, allPrices)).data?.solana
        record.sol = price(p?.usd, p?.last_updated_at * 1000)
      }
    }),
  ])
  return record
}
