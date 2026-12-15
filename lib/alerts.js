import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import webpush from 'web-push'
import { isAddress } from '@solana/addresses'
import { check, cache } from './network.js'
import { rules } from './solana.js'
import { decodeMarinade, epochInfo } from './discovery.js'
import { readPool, decodeJito, stakeAccount } from './stake.js'
import { changes, policyChanges, DAY, fields, monitored } from '../public/model.js'

const products = { jup: 'Jupiter DAO', msol: 'Marinade Liquid', jitosol: 'JitoSOL', sol: 'Native SOL' }
const digest = (s) => createHash('sha256').update(s).digest('hex')
const hosts = [
  'fcm.googleapis.com',
  'updates.push.services.mozilla.com',
  'web.push.apple.com',
  'push.services.mozilla.com',
]
export function subscription(input) {
  if (!input) return null
  const url = new URL(input.endpoint)
  check(
    url.protocol === 'https:' &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.hash &&
      url.pathname.length > 1,
  )
  check(
    hosts.includes(url.hostname) ||
      url.hostname.endsWith('.notify.windows.com') ||
      url.hostname.endsWith('.push.apple.com'),
  )
  const { auth, p256dh } = input.keys
  check(
    typeof auth === 'string' &&
      typeof p256dh === 'string' &&
      Buffer.from(auth, 'base64url').length === 16 &&
      Buffer.from(p256dh, 'base64url').length === 65,
  )
  return { endpoint: url.href, keys: { auth, p256dh } }
}
function validate(w) {
  check(w && Object.hasOwn(products, w.id) && Number.isSafeInteger(w.saved))
  const account = w.id === 'sol' && w.account ? w.account : null
  check(!account || (typeof account === 'string' && isAddress(account)))
  const due = w.due ? Date.parse(w.due + 'T00:00:00Z') : null
  check(!w.due || (/^\d{4}-\d\d-\d\d$/.test(w.due) && Number.isFinite(due)))
  const end = w.id === 'jup' && w.end ? w.end : null
  check(!end || (Number.isSafeInteger(end) && end > 0 && end < 8.64e15))
  return { id: w.id, saved: w.saved, account, due, end }
}
async function observe(w) {
  if (w.id === 'sol') {
    if (w.account) return (await cache('stake-alert-' + w.account, 60000, () => stakeAccount(w.account))).data
    const c = await cache('epoch', 60000, epochInfo)
    return c.ok ? { epoch: c.data.epoch, at: c.data.at, slot: c.data.epoch } : null
  }
  if (w.id === 'jup') return (await cache('rules', 60000, rules)).data
  return (
    await cache(w.id + '-state', 60000, () => readPool(w.id, w.id === 'msol' ? decodeMarinade : decodeJito))
  ).data
}
export function inspect(w, current, now) {
  const messages = []
  if (w.due && !w.reminded && now >= w.due - DAY) {
    if (now < w.due + DAY)
      messages.push(
        'Your UTC target date is ' + (now >= w.due ? 'today.' : 'tomorrow.') + ' Recheck your exit plan.',
      )
    w.reminded = true
  }
  if (w.end && !w.claimed && now >= w.end) {
    if (now - w.end < DAY)
      messages.push('The saved cooldown time has passed. Confirm the current escrow status.')
    w.claimed = true
  }
  if (
    !current ||
    !Number.isSafeInteger(current.slot) ||
    !Number.isFinite(current.at) ||
    now - current.at > 180000 ||
    current.at > now + 60000
  ) {
    w.unavailable = true
    return messages
  }
  w.unavailable = false
  w.checked = current.at
  const prev = w.prev
  if (prev && current.slot <= prev.slot) return messages
  if (prev) {
    if (w.id === 'sol' && !w.account) {
      if (current.epoch > prev.epoch)
        messages.push('A new epoch began. Check stake activity before withdrawing.')
    } else {
      const diff = w.id === 'jup' ? changes(prev, current) : policyChanges(prev, current)
      if (!diff) {
        w.unavailable = true
        return messages
      }
      if (diff.length) messages.push(diff.map((d) => d.label).join(', ') + ' changed. Review your watch.')
    }
  }
  const keep = ['slot', 'epoch', ...Object.keys(w.id === 'jup' ? fields : monitored)]
  w.prev = Object.fromEntries(keep.filter((k) => Object.hasOwn(current, k)).map((k) => [k, current[k]]))
  return messages
}
export function createAlerts({
  dir = fileURLToPath(new URL('../.private/', import.meta.url)),
  read = observe,
  send = webpush.sendNotification,
  now = Date.now,
} = {}) {
  const file = join(dir, 'alerts.json')
  let store = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
  function save() {
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    writeFileSync(file + '.tmp', JSON.stringify(store), { mode: 0o600 })
    renameSync(file + '.tmp', file)
  }
  function init() {
    if (!store) {
      store = { keys: webpush.generateVAPIDKeys(), users: {} }
      save()
    }
    return store.keys.publicKey
  }
  function state(user) {
    return {
      active: !!user,
      push: !!user?.sub,
      failed: !!user?.failed,
      events: user?.events || [],
      watches: user?.watches.map(({ id, checked, unavailable }) => ({ id, checked, unavailable })) || [],
    }
  }
  async function dispatch(user, events) {
    user.events = [...events, ...user.events].slice(0, 25)
    if (!user.sub) return
    try {
      const first = events[0]
      await send(
        user.sub,
        JSON.stringify({
          title: 'Stake Brief · ' + products[first.id],
          body: first.message + (events.length > 1 ? ' More updates in My watch.' : ''),
          id: first.id,
        }),
        {
          TTL: 7200,
          timeout: 10000,
          vapidDetails: {
            subject: process.env.VAPID_SUBJECT || 'mailto:postmaster@localhost',
            ...store.keys,
          },
        },
      )
      user.failed = false
    } catch (e) {
      user.failed = true
      if ([404, 410].includes(e.statusCode)) user.sub = null
    }
  }
  async function poll(user) {
    const events = []
    await Promise.all(
      user.watches.map(async (w) => {
        let data
        try {
          data = await read(w)
        } catch {}
        for (const message of inspect(w, data, now())) events.push({ id: w.id, message, at: now() })
      }),
    )
    if (events.length) await dispatch(user, events)
  }
  async function handle(body) {
    check(typeof body.token === 'string' && /^[a-f0-9]{64}$/.test(body.token))
    const id = digest(body.token)
    const old = store?.users[id]
    if (body.op === 'disable') {
      if (old) {
        delete store.users[id]
        save()
      }
      return state(null)
    }
    if (body.op === 'status') return state(old)
    if (body.op === 'test') {
      check(old && (!old.tested || now() - old.tested > 15000))
      old.tested = now()
      await dispatch(old, [
        { id: old.watches[0].id, message: 'Test alert only. No action needed.', at: now() },
      ])
      save()
      return state(old)
    }
    check(['enable', 'sync'].includes(body.op))
    if (body.op === 'sync' && !old) return state(null)
    check(Array.isArray(body.watches) && body.watches.length > 0 && body.watches.length <= 4)
    const watches = body.watches.map(validate)
    check(new Set(watches.map((w) => w.id)).size === watches.length)
    const sub = body.op === 'sync' ? old.sub : subscription(body.subscription)
    init()
    check(old || Object.keys(store.users).length < 50)
    const user = {
      sub,
      watches: watches.map(
        (w) => old?.watches.find((o) => o.id === w.id && o.saved === w.saved && o.account === w.account) || w,
      ),
      events: old?.events.filter((e) => watches.some((w) => w.id === e.id)) || [],
      expires: now() + 30 * DAY,
      failed: body.op === 'sync' && old.failed,
      tested: old?.tested,
    }
    store.users[id] = user
    await poll(user)
    save()
    return state(user)
  }
  let busy = false
  async function tick() {
    if (!store || busy || !Object.keys(store.users).length) return
    busy = true
    try {
      for (const [id, user] of Object.entries(store.users)) {
        if (store.users[id] !== user) continue
        if (user.expires < now()) delete store.users[id]
        else await poll(user)
      }
      save()
    } finally {
      busy = false
    }
  }
  return { init, handle, tick }
}
