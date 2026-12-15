const key = 'stake-brief:alerts:1'
export function alertsUI({ $, watches, btn, fetchJSON, stamp, esc, productNames }) {
  const remote = !['localhost', '127.0.0.1'].includes(window.location.hostname)
  let token,
    info,
    busy = false,
    err = '',
    registration,
    publicKey,
    offline = false,
    queue = Promise.resolve()
  try {
    token = localStorage.getItem(key)
  } catch {}
  const canPush = () =>
    !!(window.isSecureContext && window.Notification && navigator.serviceWorker && window.PushManager)
  const status = () =>
    offline
      ? 'Status unavailable'
      : !info?.active
        ? token
          ? 'Checking alerts'
          : 'Alerts off'
        : info.failed
          ? 'Push failed · inbox active'
          : info.push && canPush() && Notification.permission === 'granted'
            ? 'Push and inbox on'
            : 'Inbox on'
  function strip() {
    if (remote)
      return '<div id="alertBar"><span>Checks run while this tab is open and visible. Background alerts require the local server.</span></div>'
    return `<div id="alertBar"><span>${status()}${info?.events?.length ? ' · ' + info.events.length + ' recent' : ''}</span>${btn('alertSettings', 'Background alerts', 'Bell', 'link')}</div>`
  }
  function panel() {
    const supported = canPush(),
      active = info?.active
    const events = info?.events || []
    return `<div class="between"><h3>${status()}</h3>${active ? btn('alertRefresh', 'Refresh', 'RefreshCw', 'link') : ''}</div>
   <p>Check saved watches every two minutes, even after this tab closes. Keep the local server running. Your device must be awake for local checks.</p>
   <p>Get updates for staking rule changes, saved JUP cooldown times and UTC target dates. Native SOL tracks stake account changes or new epochs for hypothetical watches.</p>
   <small>Enabling alerts saves product IDs, reminder times and any watched native stake account on this server for 30 days after setup or watch updates. Changes to your watches sync automatically. No wallet balances or target amounts are sent. Push also stores a browser subscription and can show product names on the lock screen.</small>
   ${supported ? (Notification.permission === 'denied' ? '<p>Browser notifications are blocked. Enable them in site settings or use the inbox.</p>' : '') : '<p>Push is unavailable in this browser. Use the inbox here or open Stake Brief in a browser with Web Push.</p>'}
   <div class="actions">
   ${supported && Notification.permission !== 'denied' && (!info?.push || info?.failed || Notification.permission !== 'granted') ? btn('alertPush', 'Enable push', 'Bell', 'btn primary') : ''}
   ${!active || info?.push ? btn('alertInbox', 'Use inbox only', 'Inbox') : ''}
   ${active ? btn('alertTest', 'Send test alert') : ''}${token ? btn('alertOff', 'Turn off and delete', 'Trash2', 'link') : ''}
   </div>
   <div role="status">${busy ? 'Updating alerts…' : esc(err)}</div>
   ${
     active
       ? `<div class="alertsHistory"><h3>Background checks</h3>${info.watches.map((w) => `<p>${productNames[w.id]} · ${w.unavailable ? 'Check unavailable' : w.checked ? stamp(w.checked) : 'Pending'}</p>`).join('')}
   <h3>Recent alerts</h3>${events.length ? events.map((e) => `<p><strong>${productNames[e.id]}</strong> · ${esc(e.message)}<br><small>${stamp(e.at)}</small></p>`).join('') : '<p>No alerts in the inbox yet.</p>'}</div>`
       : ''
   }`
  }
  function draw() {
    if ($('#alertBar')) $('#alertBar').outerHTML = strip()
    if ($('#alertPanel')) {
      $('#alertPanel').innerHTML = panel()
      for (const b of $('#alertPanel').querySelectorAll('button')) b.disabled = busy
    }
  }
  async function prepare() {
    if (!canPush() || registration) return
    const config = await fetchJSON('alerts/key')
    if (!config?.publicKey) throw Error()
    publicKey = Uint8Array.from(atob(config.publicKey.replace(/-/g, '+').replace(/_/g, '/')), (c) =>
      c.charCodeAt(0),
    )
    await navigator.serviceWorker.register('/notify-sw.js')
    registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => setTimeout(reject, 12000)),
    ])
  }
  async function request(op, subscription) {
    if (op === 'enable' && !token) {
      const id = Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
        x.toString(16).padStart(2, '0'),
      ).join('')
      localStorage.setItem(key, id)
      token = id
    }
    if (remote || !token) return
    const data = await fetchJSON('alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        op,
        subscription,
        watches: op === 'enable' || op === 'sync' ? watches() : undefined,
      }),
    })
    if (typeof data?.active !== 'boolean') throw Error()
    info = data
    offline = false
    if (!data.active) {
      localStorage.removeItem(key)
      token = null
    }
  }
  async function unsubscribe() {
    if (!canPush()) return
    const reg = registration || (await navigator.serviceWorker.getRegistration('/'))
    const sub = await reg?.pushManager.getSubscription()
    if (sub) await sub.unsubscribe()
  }
  function sync() {
    if (remote || !token) return
    queue = queue
      .then(async () => {
        const empty = !watches().length
        await request(empty ? 'disable' : 'sync')
        if (empty) await unsubscribe()
      })
      .catch(() => {
        offline = true
        err = 'Sync failed. Check the local server and retry.'
      })
      .finally(draw)
    return queue
  }
  async function run(action) {
    if (busy) return
    busy = true
    err = ''
    draw()
    try {
      if (action === 'alertPush') {
        const permission = await Notification.requestPermission()
        if (permission !== 'granted') {
          err = 'Push permission was not granted. You can use the inbox.'
          return
        }
        await prepare()
        let sub = await registration.pushManager.getSubscription()
        if (sub && String(new Uint8Array(sub.options.applicationServerKey)) !== String(publicKey)) {
          await sub.unsubscribe()
          sub = null
        }
        sub =
          sub ||
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: publicKey,
          }))
        await request('enable', sub.toJSON())
      } else if (action === 'alertInbox') {
        await request('enable', null)
        await unsubscribe()
      } else if (action === 'alertOff') {
        await request('disable')
        await unsubscribe()
      } else if (action === 'alertTest') {
        await request('test')
        err = info.failed
          ? 'Push was not delivered. Check the inbox.'
          : info.push
            ? 'Test sent to the push service. Check your device.'
            : 'Test added to the inbox.'
      } else await request('status')
    } catch {
      if (action === 'alertRefresh' || action === 'alertOff') offline = true
      err =
        action === 'alertPush'
          ? 'Push setup failed. Check site permissions or choose inbox only.'
          : 'Could not confirm the update. Check the server and retry in a few seconds.'
    } finally {
      busy = false
      draw()
    }
  }
  function dialog() {
    return ['Background alerts', `<div id="alertPanel" class="stack">${panel()}</div>`]
  }
  function refresh() {
    if (!remote && token && !busy) run('alertRefresh')
  }
  return { strip, dialog, run, sync, refresh }
}
