import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createECDH, randomBytes } from 'node:crypto'
import webpush from 'web-push'
import { createAlerts, inspect, subscription } from '../lib/alerts.js'
import { DAY } from '../public/model.js'
const now = Date.UTC(2026, 11, 15, 12)
const fakeSub = () => ({
  endpoint: 'https://fcm.googleapis.com/fcm/send/test-only',
  keys: {
    p256dh: createECDH('prime256v1').generateKeys().toString('base64url'),
    auth: randomBytes(16).toString('base64url'),
  },
})
test('push destinations must be known HTTPS push providers', () => {
  for (const endpoint of [
    'http://fcm.googleapis.com/test',
    'https://127.0.0.1/test',
    'https://fcm.googleapis.com.invalid/test',
    'https://fcm.googleapis.com:991/test',
  ])
    assert.throws(() => subscription({ ...fakeSub(), endpoint }))
})
test('incomplete checks never erase baselines and reminders only fire once', () => {
  const w = { id: 'jup', due: now + DAY, end: now, prev: { slot: 10, seconds: 604800 } }
  assert.equal(inspect(w, null, now).length, 2)
  assert.equal(inspect(w, null, now).length, 0)
  assert.equal(w.prev.slot, 10)
  assert.equal(inspect(w, { slot: 11, seconds: 500000, at: now }, now).length, 1)
  assert.equal(inspect(w, { slot: 12, seconds: 500000, at: now }, now).length, 0)
})
test('native checkpoints and updated stake authority are separate cases', () => {
  assert.equal(
    inspect({ id: 'sol', prev: { epoch: 11, slot: 11 } }, { epoch: 12, slot: 12, at: now }, now).length,
    1,
  )
  assert.equal(
    inspect(
      { id: 'sol', account: 'a', prev: { owner: 'b', slot: 11 } },
      { owner: 'c', slot: 12, at: now },
      now,
    ).length,
    1,
  )
})
test('closed-tab worker persists state, encrypts one alert, supports inbox fallback and deletes on opt-out', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'stake-alert-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  let slot = 0,
    fee = 0.001
  const sent = []
  const settings = {
    dir,
    now: () => now,
    read: async () => ({ slot: ++slot, fee, at: now }),
    send: async (sub, payload, opts) => {
      const request = webpush.generateRequestDetails(sub, payload, opts)
      sent.push({ body: request.body, payload })
    },
  }
  const token = randomBytes(32).toString('hex')
  const opts = { op: 'enable', token, subscription: fakeSub(), watches: [{ id: 'msol', saved: now }] }
  const first = createAlerts(settings)
  assert.equal((await first.handle(opts)).events.length, 0)
  fee = 0.002
  const worker = createAlerts(settings)
  await worker.tick()
  await worker.tick()
  assert.equal(sent.length, 1)
  assert.match(sent[0].payload, /fee changed/)
  assert.ok(!sent[0].body.includes('fee changed'))
  const state = await worker.handle({ op: 'status', token })
  assert.equal(state.events.length, 1)
  assert.ok(!JSON.stringify(state).includes('fcm.googleapis.com'))
  await worker.handle({ ...opts, subscription: null })
  fee = 0.003
  await worker.tick()
  assert.equal(sent.length, 1)
  assert.equal((await worker.handle({ op: 'status', token })).events.length, 2)
  await worker.handle({ op: 'disable', token })
  assert.equal((await createAlerts(settings).handle({ op: 'status', token })).active, false)
})
