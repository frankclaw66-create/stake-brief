import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { base58 } from '@scure/base'
import { walletSession } from '../public/wallet.js'
import { estimateEpoch, redeem } from '../public/model.js'
import { addrs as a, marinade } from '../public/product.js'
import { decodeMarinade, readBalance, tokenAccount, scan } from '../lib/discovery.js'

function mockWallet() {
  const chains = ['solana:mainnet']
  let signal, unregister
  let calls = []
  const acct = { chains, address: a.wallet }
  const provider = {
    chains,
    name: 'Test',
    features: {
      'standard:connect': {
        connect: async () => {
          calls.push('connect')
          return { accounts: [acct] }
        },
      },
      'standard:events': {
        on: (type, cb) => {
          assert.equal(type, 'change')
          signal = cb
          return () => {
            signal = null
          }
        },
      },
      'standard:disconnect': {
        disconnect: async () => {
          calls.push('disconnect')
        },
      },
      'solana:signTransaction': { signTransaction: () => assert.fail('No signing allowed') },
    },
  }
  const registry = {
    get: () => [provider, { chains: ['solana:devnet'], features: provider.features }],
    on: (event, fn) => {
      if (event === 'unregister') unregister = fn
    },
  }
  const session = walletSession(registry, (owner) => {
    assert.equal(owner, a.wallet)
    calls.push('clear')
  })
  return {
    provider,
    session,
    calls,
    change: (accounts) => signal({ accounts }),
    remove: () => unregister(provider),
  }
}
test('only connects on intent, selects mainnet and disconnects', async () => {
  const { session, provider, calls } = mockWallet()
  assert.deepEqual(session.list(), [provider])
  assert.deepEqual(calls, [])
  assert.equal(await session.connect(provider), a.wallet)
  await session.disconnect()
  assert.deepEqual(calls, ['connect', 'clear', 'disconnect'])
  assert.equal(session.address, undefined)
})
test('account change, provider removal and cancelled requests clear the session', async () => {
  const { session, provider, change, remove } = mockWallet()
  await session.connect(provider)
  change([{ chains: provider.chains, address: a.mint }])
  assert.equal(session.address, undefined)
  await session.connect(provider)
  remove()
  assert.equal(session.address, undefined)
  const pending = session.connect(provider)
  session.cancel()
  assert.equal(await pending, null)
  assert.equal(session.address, undefined)
  provider.features['standard:connect'].connect = async () => {
    throw Error('rejected')
  }
  await assert.rejects(session.connect(provider))
  assert.equal(session.address, undefined)
})
test('standard wallet accounts require the correct SPL program, owner, mint and precision', async () => {
  assert.equal(await tokenAccount(a.wallet, marinade.mint), 'F5YVvMmaaNNksxeHkSaFga2Cv7pgSoPo7yrHkPjAuB3w')
  const d = Buffer.alloc(165)
  d.set(base58.decode(marinade.mint))
  d.set(base58.decode(a.wallet), 32)
  d.writeBigUInt64LE(1234567890n, 64)
  d[108] = 1
  const ac = { owner: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', data: [d.toString('base64'), 'base64'] }
  assert.equal(readBalance(ac, a.wallet, marinade.mint, 9).amount, 1.23456789)
  assert.throws(() => readBalance(ac, a.wallet, a.mint, 6))
  assert.throws(() => readBalance(ac, a.program, marinade.mint, 9))
  assert.throws(() => readBalance({ ...ac, owner: a.program }, a.wallet, marinade.mint, 9))
  assert.equal(readBalance(null, a.wallet, marinade.mint, 9).amount, 0)
  assert.deepEqual(await scan('not a wallet'), { error: 'invalid' })
})
test('malformed or failed RPC cannot appear as an empty wallet', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('unavailable')
  })
  assert.deepEqual(await scan(a.wallet), { position: null, tokens: null, native: null })
})
test('decode Marinade state, reject the wrong program and apply fee and minimum', () => {
  const raw = JSON.parse(readFileSync(new URL('marinade.json', import.meta.url)))
  const state = decodeMarinade(raw)
  assert.equal(state.fee, 0.002)
  assert.equal(state.rate, 6115778344 / 2 ** 32)
  assert.equal(redeem(2, state).net, 2 * state.rate * 0.998)
  assert.equal(redeem(0.2, state).below, true)
  assert.equal(redeem(2, { ...state, paused: true }), null)
  raw.value[0].owner = a.program
  assert.throws(() => decodeMarinade(raw))
})
test('estimates an additional epoch at the cutoff and hides stale timing', () => {
  const clock = { epoch: 30, at: 1e10, slotIndex: 360000, slotsInEpoch: 432000, ms: 200 }
  assert.equal(estimateEpoch(clock, clock.at).number, 31)
  assert.equal(estimateEpoch({ ...clock, slotIndex: 402000 }, clock.at).number, 32)
  assert.equal(estimateEpoch(clock, clock.at + 200000), null)
})
