import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { readFileSync } from 'node:fs'
import { dateKey, DAY } from '../public/model.js'
import { addrs } from '../public/product.js'

test('comparison, overview, contract, planner, private report, watch, alert inbox and portfolio', async (t) => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8')
  const { window: w } = new JSDOM(html, { url: 'http://localhost:5173/' })
  const timers = new Set(),
    timer = setTimeout
  t.after(() => timers.forEach((id) => clearTimeout(id)))
  const now = Date.now(),
    due = dateKey(now + 30 * DAY)
  const pool = { at: now, slot: 12345, rate: 1.25, fee: 0.002, paused: false }
  const wdata = {
    'staking-yields': {
      clock: { slotIndex: 200000, slotsInEpoch: 432000, epoch: 4, at: now, ms: 400 },
      sol: { usd: 50, at: now },
      msol: { data: { mean: 5, apy: 5, at: now }, exit: pool },
    },
    'staking/msol': {
      pool,
      verified: true,
      clock: { slotIndex: 200000, slotsInEpoch: 432000, epoch: 4, at: now, ms: 400 },
      quote: { asset: 65, sol: 52, at: now, solAt: now },
    },
    scan: {
      position: { held: 40, at: now, end: now + DAY, owner: addrs.wallet },
      tokens: { jup: { amount: 2 }, at: now },
      native: { accounts: [] },
      markets: { jup: { usd: 2, at: now } },
    },
  }
  const requests = []
  const errors = []
  w.addEventListener('error', (e) => errors.push(e.message))
  w.scrollTo = () => {}
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  const inspections = []
  const mockFetch = async (path, options) => {
    if (path === '/api/inspect') {
      const { address } = JSON.parse(options.body)
      return new Promise((resolve) =>
        inspections.push((ok = true) =>
          resolve({
            ok,
            json: async () => ({
              address,
              kind: 'system',
              slot: 3,
              at: now,
              lamports: 1000,
              program: '11111111111111111111111111111111',
              space: 0,
              executable: false,
            }),
          }),
        ),
      )
    }
    if (path === '/api/alerts') {
      const body = JSON.parse(options.body)
      requests.push(body)
      return { ok: true, json: async () => ({ active: body.op !== 'disable', watches: [], events: [] }) }
    }
    return { ok: true, json: async () => structuredClone(wdata[path.slice(5)] || {}) }
  }
  for (const [key, value] of Object.entries({
    Event: w.Event,
    setTimeout: (...args) => {
      const id = timer(...args)
      timers.add(id)
      return id
    },
    window: w,
    document: w.document,
    localStorage: w.localStorage,
    history: w.history,
    location: w.location,
    matchMedia: () => ({ matches: true }),
    fetch: mockFetch,
    setInterval: () => 0,
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
    t.after(() => (old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]))
  }
  const tick = () => new Promise((r) => setImmediate(r))
  const $ = (q) => w.document.querySelector(q)
  const click = async (a) => {
    const b = $(($('#dialog').open ? '#dialog ' : '') + '[data-act="' + a + '"]')
    assert.ok(b && !b.disabled, a)
    b.click()
    await tick()
    assert.deepEqual(errors, [])
  }
  const fill = (id, value) => {
    const node = $(id)
    node.value = value
    node.dispatchEvent(new w.Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
  }
  await import('../public/app.js')
  await tick()
  const first = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
  fill('#homeQuery', '0x' + 'a'.repeat(40))
  assert.match($('#results').textContent, /Solana mainnet only/)
  fill('#homeQuery', 'z'.repeat(44))
  assert.equal(inspections.length, 0)
  fill('#homeQuery', first)
  fill('#homeQuery', addrs.wallet)
  assert.equal(inspections.length, 2)
  inspections[1]()
  await tick()
  inspections[0]()
  await tick()
  assert.ok($('#homeRead').textContent.includes(addrs.wallet))
  assert.ok(!$('#homeRead').textContent.includes(first))
  fill('#homeQuery', first)
  inspections[2](false)
  await tick()
  assert.match($('#homeRead').textContent, /Could not verify/)
  await click('clearQuery')
  assert.equal($('#homeRead').textContent, '')
  await click('browse:staking')
  fill('#exploreAmount', 50)
  fill('#exploreDays', 30)
  assert.match($('.breakEven').textContent, /15 days/)
  fill('#compareGoal', 2700)
  assert.match($('.simGrid').textContent, /SOL would need to rise/)
  assert.match($('.simGrid').textContent, /Est. claim/)
  const reviewButton = $('[data-act="comparePlan:msol"]')
  $('#compareGoal').dispatchEvent(new w.Event('change', { bubbles: true }))
  assert.ok(reviewButton.isConnected, 'blurring the target must preserve the clicked button')
  await click('comparePlan:msol')
  await click('contract')
  await click('planner')
  assert.equal($('#liquidQty').value, '40')
  assert.equal($('#liquidGoal').value, '2700')
  assert.equal($('#liquidDue').value, '')
  assert.equal($('#liquidWait').value, '30')
  assert.match($('#liquidResult').textContent, /Estimated rewards/)
  fill('#liquidDue', due)
  assert.match($('#liquidResult').textContent, /After target date/)
  fill('#liquidWait', 0)
  assert.match($('#liquidResult').textContent, /By target date/)
  fill('#liquidWait', 30)
  fill('#liquidQty', 0.1)
  assert.match($('#liquidResult').textContent, /1.0043/)
  assert.doesNotMatch($('#liquidResult').textContent, /Estimated claim|after fee/)
  assert.ok($('[data-act="saveAsset"]').disabled)
  fill('#liquidQty', 40)
  fill('#liquidGoal', 2700)
  assert.match($('#decisionBox').textContent, /below your target/i)
  await click('report')
  assert.ok(!$('#reportText').value.includes('40 mSOL'))
  $('#personalReport').click()
  assert.ok($('#reportText').value.includes('40 mSOL'))
  assert.ok(!$('#reportText').value.includes(addrs.wallet))
  await click('close')
  await click('saveAsset')
  await click('confirmAsset')
  assert.ok(!requests.length)
  pool.fee = 0.003
  pool.slot++
  await click('liquidRefresh')
  assert.match($('#decisionBox').textContent, /0.05 SOL less/)
  await click('alertSettings')
  await click('alertInbox')
  assert.equal(requests.at(-1).op, 'enable')
  assert.deepEqual(Object.keys(requests.at(-1).watches[0]).sort(), ['due', 'id', 'saved'])
  await click('alertOff')
  assert.equal(requests.at(-1).op, 'disable')
  await click('close')
  await click('reviewAsset')
  assert.equal($('#liquidQty').value, '40')
  await click('wallet')
  await click('scanSample')
  assert.match($('.portfolio').textContent, /\$80\.00/)
  await click('useStake')
  await click('overview')
  await click('share')
  $('#personalReport').click()
  assert.ok(!$('#reportText').value.includes(addrs.wallet))
  assert.match($('#reportText').value, /40 JUP/)
  w.close()
})
