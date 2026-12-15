import test from 'node:test'
import assert from 'node:assert/strict'
import { base58 } from '@scure/base'
import { addrs } from '../public/product.js'
import {
  classify,
  system,
  tokenPrograms,
  tokenDetails,
  collectHoldings,
  marketDetails,
  inspect,
} from '../lib/inspect.js'
import { publicKey, decimal } from '../public/address.js'

const context = { slot: 111 }
const account = (owner, bytes = Buffer.alloc(0), executable = false) => ({
  context,
  value: {
    owner,
    executable,
    lamports: 500,
    space: bytes.length,
    data: [bytes.toString('base64'), 'base64'],
  },
})
const parsed = (owner, type, info) => ({
  context,
  value: { owner, executable: false, data: { parsed: { type, info } } },
})
test('address lookup validates the decoded length before a network call', async () => {
  for (const s of [
    '',
    '1'.repeat(31),
    'z'.repeat(44),
    '0x' + 'A'.repeat(40),
    '1'.repeat(33),
    addrs.mint.toLowerCase().replace(/^./, '0'),
  ]) {
    assert.equal(publicKey(s), false)
    assert.deepEqual(await inspect(s), { error: 'invalid' })
  }
  for (const v of [system, ...Object.values(addrs)]) assert.equal(publicKey(v), true)
})
test('system balances, data and absent records are distinct', () => {
  assert.equal(classify(addrs.wallet, account(system)).kind, 'system')
  assert.equal(classify(addrs.wallet, account(system, Buffer.alloc(80))).kind, 'systemData')
  assert.equal(classify(addrs.wallet, account(addrs.program, Buffer.alloc(82))).kind, 'data')
  const missing = classify(addrs.wallet, { context, value: null })
  assert.equal(missing.kind, 'missing')
  assert.equal(missing.lamports, undefined)
  assert.throws(() => classify(addrs.wallet, { context, value: undefined }))
})
test('executable flag and loader state distinguish programs from upgrade records', () => {
  const loader = 'BPFLoaderUpgradeab1e11111111111111111111111'
  const program = Buffer.alloc(36)
  program.writeUInt32LE(2)
  program.set(base58.decode(addrs.data), 4)
  assert.equal(classify(addrs.program, account(loader, program, true)).link, addrs.data)
  assert.equal(classify(addrs.program, account(loader, program, false)).kind, 'data')
  const b = Buffer.alloc(45)
  b.writeUInt32LE(3)
  b.writeBigUInt64LE(123n, 4)
  assert.equal(classify(addrs.data, account(loader, b)).upgrade.authority, null)
  b[12] = 1
  b.set(base58.decode(addrs.upgrade), 13)
  assert.deepEqual(classify(addrs.data, account(loader, b)).upgrade, {
    authority: addrs.upgrade,
    deployed: 123,
  })
  b[12] = 3
  assert.throws(() => classify(addrs.data, account(loader, b)))
})
test('both token standards require initialized mint data and a consistent owner', () => {
  for (const program of tokenPrograms) {
    const r = classify(addrs.mint, account(program, Buffer.alloc(82)))
    const info = {
      isInitialized: true,
      supply: '18446744073709551615',
      decimals: 9,
      mintAuthority: null,
      freezeAuthority: addrs.wallet,
      extensions: [{ extension: 'transferHook' }],
    }
    const m = tokenDetails(r, parsed(program, 'mint', info))
    assert.equal(m.mint, addrs.mint)
    assert.equal(m.freezeAuthority, addrs.wallet)
    assert.equal(decimal(m.supply, 9), '18,446,744,073.709551615')
    assert.equal(decimal('1', 9), '0.000000001')
    assert.deepEqual(m.extensions, ['transferHook'])
    assert.throws(() => tokenDetails(r, parsed(system, 'mint', info)))
    assert.throws(() => tokenDetails(r, parsed(program, 'mint', { ...info, isInitialized: false })))
    assert.throws(() => tokenDetails(r, parsed(program, 'mint', { ...info, freezeAuthority: undefined })))
  }
})
test('an SPL account records owner, frozen state and balance separately from the mint', () => {
  const r = classify(addrs.holder, account(tokenPrograms[0], Buffer.alloc(165)))
  const info = {
    owner: addrs.escrow,
    mint: addrs.mint,
    tokenAmount: { amount: '500000', decimals: 6 },
    state: 'frozen',
  }
  const t = tokenDetails(r, parsed(tokenPrograms[0], 'account', info))
  assert.equal(t.holder, addrs.escrow)
  assert.equal(t.mint, addrs.mint)
  assert.equal(t.frozen, true)
  assert.equal(decimal(t.raw, t.decimals), '0.5')
})
test('wallet totals group nonzero token accounts, keep exact units and flag an incomplete read', () => {
  const row = (amount, owner = addrs.wallet) => ({
    account: parsed(tokenPrograms[0], 'account', {
      mint: addrs.mint,
      owner,
      tokenAmount: { amount, decimals: 6 },
      state: 'initialized',
    }).value,
  })
  const r = collectHoldings(addrs.wallet, [
    { context, value: [row('0'), row('8000001'), row('2999999'), row('888', addrs.escrow)] },
    null,
  ])
  assert.equal(r.count, 1)
  assert.equal(r.rows[0].raw, '11000000')
  assert.equal(r.incomplete, true)
  const empty = collectHoldings(addrs.wallet, [
    { context, value: [] },
    { context, value: [] },
  ])
  assert.equal(empty.count, 0)
  assert.equal(empty.incomplete, false)
})
test('CoinGecko identity requires exact mint and only fresh prices are valued', () => {
  const m = {
    id: 'jupiter-exchange-solana',
    name: 'Jupiter',
    symbol: 'JUP',
    platforms: { solana: addrs.mint },
    market_data: { current_price: { usd: 1 }, last_updated: new Date().toISOString() },
  }
  assert.equal(marketDetails(addrs.mint, m).quote.usd, 1)
  assert.throws(() => marketDetails(addrs.holder, m))
  assert.throws(() => marketDetails(addrs.mint, { ...m, id: '<script>' }))
  m.market_data.last_updated = new Date(Date.now() - 901000).toISOString()
  assert.equal(marketDetails(addrs.mint, m).quote, null)
})
test('standard mints use one finalized reading even if a subsequent RPC node would lag', () => {
  const bytes = Buffer.alloc(82)
  bytes.writeUInt32LE(1)
  bytes.set(base58.decode(addrs.wallet), 4)
  bytes.writeBigUInt64LE(18446744073709551615n, 36)
  bytes[44] = 6
  bytes[45] = 1
  bytes.writeUInt32LE(1, 46)
  bytes.set(base58.decode(addrs.escrow), 50)
  for (const owner of tokenPrograms) {
    const m = classify(addrs.mint, account(owner, bytes))
    assert.equal(m.kind, 'mint')
    assert.equal(m.mintAuthority, addrs.wallet)
    assert.equal(m.freezeAuthority, addrs.escrow)
    assert.equal(m.supply, '18446744073709551615')
    assert.equal(m.decimals, 6)
  }
  bytes[46] = 2
  assert.equal(classify(addrs.mint, account(tokenPrograms[0], bytes)).kind, 'tokenData')
})
