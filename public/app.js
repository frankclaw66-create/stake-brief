import { addressCard, publicKey } from './address.js'
import { setupMotion, enterPage } from './interactions.js'
import { alertsUI } from './alerts.js'
import { assessment, changeImpact, portfolio, usd, breakEven } from './insights.js'
import { pools } from './daos.js'
import { explorer as createExplorer } from './explore.js'
import { archivedEvents } from './replay-data.js'
import { cooldownExample, earlyClaim } from './model.js'
import { getWallets } from './assets/standard.js'
import { walletSession } from './wallet.js'
import { marinade, stakeProducts } from './product.js'
import { policyChanges, replayFee } from './model.js'
import { glyph } from './icons.js'
import { addrs, urls, archival } from './product.js'
import { capture } from './reference.js'
import {
  DAY as day,
  dateKey,
  span,
  project,
  returns,
  validQty,
  validUSD,
  validPlan,
  changes,
} from './model.js'
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)]
const I = (n, s = 18, cl = '') =>
  `<svg class="${cl}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyph[n]}</svg>`
const ic = (name, c = '') => `<span class="ico ${c}">${I(name, 21)}</span>`
const btn = (a, label, icon = '', c = 'btn') =>
  `<button data-act="${a}" class="${c}">${icon ? I(icon, 17) : ''}${label}</button>`
const link = (a, t) => btn(a, t + I('ArrowRight', 15), '', 'link')
const ext = (url, t) =>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${t} ${I('ArrowUpRight', 14)}</a>`
const jupArt = 'assets/jup.webp'
const J = (s = 52) => `<img class="jup" width="${s}" height="${s}" src="${jupArt}" alt="">`
const sol =
  '<svg width="15" height="15" viewBox="0 0 22 20" aria-hidden="true"><path fill="currentColor" d="M4 1h18l-4 4H0zM0 8h18l4 4H4zM4 15h18l-4 4H0z"/></svg>'
const keys = {
  mint: 'JUP token mint',
  program: 'Staking program',
  locker: 'Staking configuration',
  escrow: 'Public example escrow',
  wallet: 'Public example wallet',
  holder: 'Escrow token account',
  upgrade: 'Program upgrade authority',
  data: 'Program data',
  governor: 'Governor account',
}
const short = (k) => addrs[k].slice(0, 5) + '…' + addrs[k].slice(-5)
const addr = (k) => 'https://explorer.solana.com/address/' + addrs[k]
const money = (n, places = 2) =>
  n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })
const units = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 6 })
const pc = (n) => (n === 0 ? '' : n > 0 ? '+' : '−') + Math.abs(n * 100).toFixed(2) + '%'
const dt = (v, y = false) =>
  new Date(v).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: y ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
const navs = {
  home: ['Compass', 'Explore'],
  overview: ['LayoutGrid', 'Overview'],
  contract: ['ShieldCheck', 'Contract'],
  planner: ['Route', 'Exit planner'],
  watch: ['Bookmark', 'My watch'],
}
$('#searchBtn').innerHTML = I('Search', 20) + '<span>Search</span>'
$('#help').innerHTML = I('CircleHelp', 21)
const head = (title, action = '', label = '') =>
  `<div class="section"><h2>${title}</h2>${action ? link(action, label) : ''}</div>`
const pill = (t, c = '') => `<span class="pill ${c}">${t}</span>`
const line = (a, icon, title, copy, value = '', c = '') =>
  `<button class="line" data-act="${a}">${ic(icon, c)}<span class="body"><strong>${title}</strong><p>${copy}</p></span>${value ? '<span class="value">' + value + '</span>' : ''}${I('ChevronRight', 17, 'chev')}</button>`
function chartPoints() {
  const start = Date.parse(dateKey(priceAt)) - range * day
  return prices.filter(([at]) => at >= start && at < Date.parse(dateKey(priceAt))).concat([[priceAt, price]])
}
function chart() {
  if (!historyOK() && isLive())
    return (
      '<h3>JUP price</h3><div class="row quote"><strong>' +
      money(price, 4) +
      '</strong></div>' +
      note('No verified daily series. The latest quote is still available.') +
      ext(urls.cg, 'CoinGecko')
    )
  const pts = chartPoints(),
    ys = pts.map((p) => p[1]),
    low = Math.min(...ys),
    high = Math.max(...ys),
    ret = price / pts[0][1] - 1
  const co = ys.map((v, i) => [(i * 350) / (ys.length - 1), 92 - ((v - low) / (high - low || 1)) * 82])
  let path = 'M' + co[0].join(' ')
  co.slice(1).forEach(([x, y], i) => {
    let a = co[i],
      m = (x - a[0]) * 0.22
    path += ` C${a[0] + m} ${a[1]} ${x - m} ${y} ${x} ${y}`
  })
  return `<div class="between"><h3>JUP price</h3><div class="tabs" aria-label="Price period">${[7, 30, 90].map((n) => btn('range:' + n, Math.min(n, Math.round((Date.parse(dateKey(priceAt)) - prices[0][0]) / day)) + 'D', '', range === n ? 'on' : '')).join('')}</div></div>
 <div class="row quote"><strong>${money(price, 4)}</strong>${pill(I(ret > 0 ? 'ArrowUpRight' : 'ArrowDownRight', 14) + pc(ret).replace('−', '').replace('+', ''), ret > 0 ? 'pos' : 'neg')}</div>
 <div class="plot" tabindex="0" role="group" aria-label="Daily prices, use left and right arrows to explore"><div class="tip" hidden></div><svg viewBox="0 0 350 105" preserveAspectRatio="none" aria-hidden="true">
 ${[18, 52, 86].map((y) => `<path d="M0 ${y}H350" stroke="var(--line)" stroke-dasharray="4 4"/>`).join('')}<path d="${path} V105H0Z" fill="var(--chart-fill)"/><path d="${path}" fill="none" stroke="var(--text)" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle r="4.5" cx="350" cy="${co.at(-1)[1]}" stroke="var(--surface)" stroke-width="2" fill="var(--text)"/><g class="cursor" opacity="0"><path d="M0 0V105" stroke="var(--muted)" stroke-dasharray="3 3"/><circle r="4" fill="var(--text)" stroke="var(--surface)" stroke-width="2"/></g></svg><div class="between axis">${[0, 0.33, 0.67, 1].map((f) => '<span>' + dt(pts[Math.round((pts.length - 1) * f)][0]) + '</span>').join('')}</div></div>
 <div class="between credit">${ext(urls.cg, 'CoinGecko')}${btn('sources', '' + stamp(priceAt) + ' ' + I('Info', 13), '', '')}</div>`
}
function chartEvents() {
  let p = $('.plot')
  if (!p) return
  const pts = chartPoints(),
    ys = pts.map((d) => d[1]),
    tip = $('.tip'),
    cursor = $('.cursor')
  let i = pts.length - 1
  function show(n) {
    i = Math.min(pts.length - 1, Math.max(n, 0))
    let f = i / (pts.length - 1)
    tip.hidden = false
    tip.textContent =
      dt(pts[i][0]) +
      (i === pts.length - 1 ? ' ' + new Date(priceAt).toISOString().slice(11, 16) : '') +
      ', ' +
      money(pts[i][1], 4)
    tip.style.left = 'clamp(65px,' + f * 100 + '%,calc(100% - 65px))'
    cursor.setAttribute('opacity', 1)
    cursor.setAttribute('transform', 'translate(' + 350 * f + ' 0)')
    cursor.lastChild.setAttribute(
      'cy',
      92 - ((ys[i] - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys) || 1)) * 82,
    )
  }
  p.onpointermove = (e) =>
    show(Math.round(((e.clientX - p.getBoundingClientRect().left) / p.clientWidth) * (pts.length - 1)))
  p.onpointerleave = p.onblur = () => {
    tip.hidden = true
    cursor.setAttribute('opacity', 0)
  }
  p.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      show(i + (e.key === 'ArrowLeft' ? -1 : 1))
    }
  }
}
function eventRow(a, date, t, copy, c = '', cta = '') {
  return `<button class="event" data-act="${a}"><span class="dot ${c}"></span><span class="body"><small>${date}</small><strong>${t}</strong><p>${copy}</p>${cta ? '<span class="link">' + cta + I('ArrowRight', 14) + '</span>' : ''}</span></button>`
}
function addressLine(k) {
  return `<div class="between address"><div>${keys[k]}<br><a class="mono" target="_blank" rel="noopener noreferrer" href="${addr(k)}">${short(k)} ${I('ArrowUpRight', 13)}</a></div><button aria-label="Copy ${keys[k]}" data-act="copy:${k}">${I('Copy', 16)}</button></div>`
}
const field = (id, t, val, suf = '', type = 'number', attrs = '') =>
  `<label class="field">${t}<span class="input"><input id="${id}" type="${type}" value="${val}" ${type === 'number' ? 'step="any" inputmode="decimal" autocomplete="off"' : ''} ${attrs} required>${suf ? '<span>' + suf + '</span>' : ''}</span></label>`
const pair = (a, b) => `<div class="between pair"><span>${a}</span><strong>${b}</strong></div>`
const note = (t, c = '', icon = 'Info') => `<div class="note ${c}">${I(icon, 17)}<span>${t}</span></div>`
const mini = (title, t) => '<div><h3>' + title + '</h3><p>' + t + '</p></div>'
const evidence = (url, title, stamp = 'Dec 14, 2026') =>
  `<div class="between evidence">${ext(url, title)}<small>${stamp}</small></div>`
const goPlan = () => btn('planner', 'Open exit planner ' + I('ArrowRight', 16), '', 'btn primary')
const primary = (a, t) => btn(a, t, '', 'btn primary')
function notify(t) {
  if (dialog.open) {
    $('#msg').textContent = t
    return
  }
  clearTimeout(noticeTimer)
  $('#toast').textContent = t
  $('#toast').classList.add('show')
  noticeTimer = setTimeout(() => $('#toast').classList.remove('show'), 2800)
}
function copyDone() {
  const target = document.activeElement
  const icon = target?.matches?.('[data-act^="copy:"],[data-act="copyReport"]') && target.querySelector('svg')
  if (icon && !target.classList.contains('verifiedCopy')) {
    const original = icon.outerHTML
    target.classList.add('verifiedCopy')
    icon.outerHTML = I('Check', 17)
    setTimeout(() => {
      if (target.isConnected) {
        target.classList.remove('verifiedCopy')
        const check = target.querySelector('svg')
        if (check) check.outerHTML = original
      }
    }, 1600)
  }
  notify('Copied to clipboard')
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value)
    copyDone()
  } catch {
    let t = document.createElement('textarea')
    t.value = value
    ;(dialog.open ? dialog : document.body).append(t)
    t.select()
    let ok = document.execCommand('copy')
    t.remove()
    if (ok) copyDone()
    else {
      if (!dialog.open) show('identity')
      $('#msg').textContent = 'Select and copy this text manually'
      $('#msg').append(t)
      t.select()
    }
  }
}
function download(name, text, type) {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
function engraving() {
  return `<svg viewBox="0 0 320 320" width="100%" height="100%" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".8"><g transform="translate(160 160) rotate(-26)">${Array.from({ length: 52 }, (_, i) => `<ellipse rx="143" ry="108" transform="rotate(${(i * 180) / 52})"/>`).join('')}<circle r="98"/><circle r="95"/>${Array.from({ length: 7 }, (_, i) => `<ellipse rx="92" ry="${18 + i * 11}" />`).join('')}${Array.from({ length: 6 }, (_, i) => `<ellipse ry="92" rx="${16 + i * 13}" />`).join('')}<ellipse rx="186" ry="34" stroke-width="1.5" /><ellipse rx="183" ry="39" /></g></svg>`
}
function finder() {
  return `<form role="search" id="lookup"><label class="srOnly" for="homeQuery">DAO, token or Solana public address</label><div class="findfield">${I('Search', 20)}<input id="homeQuery" type="search" aria-keyshortcuts="Meta+k Control+k" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" placeholder="DAO, token or Solana address" aria-controls="results homeRead"><kbd aria-hidden="true">${/Mac|iPhone|iPad/.test(window.navigator.platform) ? '⌘' : 'Ctrl'} K</kbd><button type="button" data-act="clearQuery" hidden aria-label="Clear search">${I('X', 18)}</button><button class="btn primary" type="submit">Search ${I('ArrowRight', 17)}</button></div></form>
 <div id="results" aria-live="polite" hidden></div>
 <div class="heroLinks">${btn('samples', 'Try an example ' + I('ArrowUpRight', 15), '', '')}<span>${I('LockKeyhole', 14)} No wallet needed</span></div><small class="readPrivacy">Pasted public addresses are checked on Solana. Never enter a private key.</small>`
}
function home() {
  return `<section class="discovery"><div class="intro">
  <h1>Explore Solana staking</h1>
  <p>Read the terms, compare rewards or check any Solana address.</p></div>
  <div id="finder">${finder()}</div>
  <figure aria-hidden="true">
   <svg class="orbit" viewBox="0 0 510 304" fill="none">
    <g transform="rotate(-18 255 152)">
    <ellipse cx="255" cy="152" rx="250" ry="86" stroke="currentColor" stroke-width="1.2"/>
    <ellipse cx="255" cy="152" rx="223" ry="70" stroke="currentColor" stroke-dasharray="3 6"/>
    <circle cx="30" cy="114.5" r="5" fill="#3465ff"/><circle cx="468" cy="107" r="7" fill="#3465ff" stroke="#fff" stroke-width="2"/>
    <circle cx="492" cy="179.5" r="3" fill="#3465ff"/>
    </g>
   </svg>
   <img src="assets/solana-coins.webp" alt="" width="1536" height="1024" fetchpriority="high">
  </figure>
 </section>
 ${watchCount() ? `<button class="savedStrip" data-act="watch">${ic('BookmarkCheck')}<span><strong>Resume your watch</strong><small>${watchCount()} saved ${watchCount() === 1 ? 'plan' : 'plans'} in this browser</small></span>${I('ArrowRight', 19)}</button>` : ''}
 <div id="homeRead" aria-live="polite" hidden></div>
 <section class="products" id="products">${board.content()}</section>`
}
function productList() {
  return `<div class="between"><h2>Staking terms</h2>${btn('coverage', 'How it works', 'Info', 'muted')}</div>
 <div class="ledgerTitles" aria-hidden="true"><span>Staking product</span><span>Time to withdraw</span><span>Rewards</span><span>Staking program</span><span></span></div>
 <button class="productRow" data-act="product:overview"><span class="row">${J(44)}<span><strong>Jupiter DAO</strong><small>JUP governance staking</small></span></span><span><small>Time to withdraw</small>${waitText()}</span><span><small>Rewards</small>Quarterly</span><span><small>Staking program</small>${upgradeText()}</span><span class="link">View terms ${I('ArrowRight', 18)}</span></button>
 ${assetLedger()}`
}
function navLinks() {
  return Object.entries(navs)
    .map(
      ([k, [icon, label]]) =>
        `<a href="${routeId(k)}" data-act="${k}" ${k === tab ? 'class="active" aria-current="page"' : ''}>${I(icon, 18)}<span>${label}</span>${k === 'watch' && watchCount() ? '<i aria-label="Saved watch"></i>' : ''}</a>`,
    )
    .join('')
}
function sectionHeading(t, sub = '') {
  return `<div class="pageHead"><div><h1>${t}</h1>${sub ? '<p>' + sub + '</p>' : ''}</div>${picked && ['overview', 'contract', 'planner'].includes(tab) ? `<button class="coinChoice" data-act="search" aria-label="Choose a different position">${J(32)} Jupiter DAO ${I('ChevronDown', 16)}</button>` : ''}</div>`
}
function productHead() {
  const action = tab === 'planner' ? '' : btn('share', 'Share report', 'Share2')
  const savedAction =
    tab === 'planner'
      ? ''
      : same()
        ? btn('watch', 'Watching', 'BookmarkCheck')
        : btn('save', saved ? 'Update watch' : 'Save watch', 'Bookmark')
  return `<div class="pageHead activeHead"><div><h1>${navs[tab][1]}</h1><div class="crumbs"><button data-act="browseAssets" aria-label="Choose a product">${J(28)} Jupiter DAO ${I('ChevronDown', 16)}</button><button data-act="identity" aria-label="Check token identity">${I(currentChain() && brief?.token?.ok ? 'BadgeCheck' : 'Info', 18)} JUP</button><button class="mono" data-act="copy:mint" aria-label="Copy JUP mint address">${short('mint')} ${I('Copy', 15)}</button></div></div><div class="actions">${action}${savedAction}</div></div>`
}
function overviewIndex() {
  return (
    sectionHeading('Overview', 'Check the terms before choosing a staking product.') +
    `<div class="grid starter overviewChoice"><div class="col"><article class="card pad stack">
 <div class="between"><h2>Staking options</h2>${btn('coverage', 'Coverage', 'Info', 'muted')}</div>
 <div class="pickRows">${productChoice('product:overview', J(42), 'Jupiter DAO', 'JUP · Governance staking', waitText())}${assetRows('assetOverview')}</div>
 <div class="between">${link('products', 'Compare withdrawal rules')}${btn('samples', 'Try an example', '', 'link')}</div></article>
 </div>
 <div class="col"><article class="card pad stack inspectCard"><div>${ic('ScanLine')}<div><h2>Inspect a position</h2><p>Use a public address to check a staking position.</p></div></div>${btn('wallet', 'Find a position', 'Search')}</article>
 <article class="card"><div class="section"><h2>Historical replays</h2>${I('History', 20)}</div><div class="list">
 ${line('replay', 'History', 'Jupiter DAO', '30 days to 7 days · Nov 2025')}
 ${line('past:msol', 'Waves', 'Marinade Liquid', 'Delayed unstake fee · Feb 2026')}
 ${line('past:jitosol', 'Layers', 'JitoSOL', 'Stake account delivery · Jan 2025')}
 ${line('past:sol', 'Landmark', 'Native SOL', 'Network cooldown limit · Jan 2024')}
 </div></article></div></div>`
  )
}
function contractIndex() {
  return (
    sectionHeading('Contract', 'Check what an address represents before you trust it with a stake.') +
    `<div class="grid starter"><article class="card pad stack"><div class="toolTitle">${ic('ShieldCheck')}<h2>Verify an address</h2></div>
 <form id="checkMint" class="stack"><label class="field">Token name or Solana address<span class="input">${I('Search')}<input id="addressQuery" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="100" placeholder="Paste a public address"></span></label>
 <div class="actions"><button class="btn primary" type="submit">Check address ${I('ArrowRight', 17)}</button>${btnType('fillMint', 'Use JUP mint')}</div></form>
 <div id="addressResult" aria-live="polite"></div>
 <small>Paste any public Solana address to read its mainnet account. Never paste a private key.</small></article>
 <article class="card"><div class="section"><h2>Explore a record</h2></div><div class="list">
 ${line('product:contract', 'ShieldCheck', 'Jupiter DAO permissions', 'See the JUP mint, program and withdrawal rules.')}
 ${productKeys.map((id) => line('assetContract:' + id, stakeProducts[id].icon, stakeProducts[id].name, id === 'sol' ? 'Stake authorities and lockups' : 'Mint and pool permissions')).join('')}
 ${line('custody', 'Vault', 'Token custody', 'Trace a Jupiter stake to its token account.')}
 ${line('market', 'ChartLine', 'Holder concentration & liquidity', 'Inspect JUP distribution and selected trading pools.')}
 ${line('history', 'History', 'Contract time machine', 'Review Jupiter’s withdrawal change.')}
 </div></article></div>`
  )
}
function btnType(action, label) {
  return `<button type="button" data-act="${action}" class="link">${label}</button>`
}
function compareProducts() {
  return [
    'Compare protocols',
    `<p>Compare standard exits. Timing depends on network conditions and account state.</p>
 <div class="productCompare">${[
   [
     'Jupiter DAO',
     waitText(),
     'JUP after the cooldown. Quarterly staking rewards.',
     'product:planner',
     urls.jup,
   ],
   [
     'Marinade Liquid',
     'About 1 epoch',
     'SOL via a ticket. Late requests may require another epoch. Published delayed fee 0.2%.',
     'assetPlan:msol',
     msolDocs,
   ],
   [
     'JitoSOL',
     'Up to 1 epoch',
     'SOL via a stake account. Published delayed fee 0.1%.',
     'assetPlan:jitosol',
     stakeProducts.jitosol.docs,
   ],
   [
     'Native SOL',
     'Variable',
     'Deactivate stake. Withdraw when inactive and unlocked. Cooldown can take multiple epochs.',
     'assetPlan:sol',
     stakeProducts.sol.docs,
   ],
 ]
   .map(
     ([name, period, desc, action, url]) =>
       `<article><div class="between"><h3>${name}</h3><strong>${period}</strong></div><p>${desc}</p><div class="between">${ext(url, 'Guide')}${link(action, 'Plan exit')}</div></article>`,
   )
   .join('')}</div>
 <small>Published terms reviewed Dec 14, 2026. See each product for current checks.</small>`,
  ]
}
function marketPanel() {
  const p = poolData[poolIndex],
    h = holderData.shares
  return [
    'Holder concentration & liquidity',
    `${marketNote}<p>GeckoTerminal reported ${units(holderData.count)} JUP holders as of ${stamp(holderData.at)}.</p>
 <div class="distribution" aria-hidden="true">${Object.values(h)
   .map((v, i) => `<i style="width:${+v}%"></i>`)
   .join('')}</div><div class="breakdown">${Object.values(h)
   .map((v, i) =>
     pair(['Top 10', 'Ranks 11 to 20', 'Ranks 21 to 40', 'Remaining holders'][i], (+v).toFixed(2) + '%'),
   )
   .join('')}</div>
 <small>Reported groups may include custodians, exchanges and pools. They do not establish individual ownership.</small>
 <label class="field">Pool snapshot<select id="pool">${poolData.map((v, i) => `<option value="${i}" ${i === poolIndex ? 'selected' : ''}>${v.title}</option>`).join('')}</select></label>
 <div id="poolSummary">${poolMetrics(p)}</div><p>Total pool reserves include both assets. They don’t tell you the price you’d receive for a sale.</p>
 ${evidence(holderAPI, 'GeckoTerminal holders', stamp(holderData.at))}<small>Pool data captured ${stamp(poolAt)}. Totals are shown for the selected pool only.</small>`,
  ]
}
function poolMetrics(p) {
  const q = plan.qty
  return (
    pair('Pool reserves', money(p.tvl, 0)) +
    pair('24-hour volume', money(p.volume, 0)) +
    (q
      ? pair('Position value at pool price', money(q * p.price)) +
        pair(
          'Value as share of reserves',
          ((100 * q * p.price) / p.tvl).toLocaleString('en-US', { maximumSignificantDigits: 3 }) + '%',
        )
      : '') +
    evidence('https://www.geckoterminal.com/solana/pools/' + p.id, 'View pool', stamp(poolAt))
  )
}

const routes = {
  home: 'explore',
  overview: 'overview',
  contract: 'contract',
  planner: 'exit-planner',
  watch: 'my-watch',
}
const msolDocs = marinade.docs
const holderAPI = 'https://api.geckoterminal.com/api/v2/networks/solana/tokens/' + addrs.mint + '/info'
const dialog = $('#dialog'),
  watchKey = 'stake-brief:watch:1',
  stamp = (t) =>
    new Date(t).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZone: 'UTC',
    }) + ' UTC'
const clean = () => ({ type: 'custom', qty: 0, part: 0, due: '', goal: 0, mode: 'full' })
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const sample = () => ({
  type: 'sample',
  qty: 1000,
  part: 500,
  goal: 200,
  due: dateKey(Date.now() + 9 * day),
  mode: 'full',
})
let tab = 'home',
  picked = false,
  plan = clean(),
  range = 30,
  saved = null,
  homeQuery = '',
  anchor,
  trail = [],
  modeModal = '',
  noticeTimer,
  monitorMode = 'check'
let chain = null,
  brief = null,
  price = capture.quote.usd,
  priceAt = capture.quote.at,
  prices = capture.prices,
  loading = true,
  position = null
let holderData = capture.holders,
  poolData = capture.markets,
  poolAt = Date.parse('2026-12-14T07:30:29Z'),
  marketNote = '',
  poolIndex = 0
let counter = 0,
  watchRead = null,
  requestId = 0,
  checkRunning = false,
  planDraft = null,
  canStore = true,
  refreshOnClose = false
try {
  const value = JSON.parse(localStorage.getItem(watchKey))
  if (
    validPlan(value?.plan) &&
    Number.isFinite(value.at) &&
    Number.isFinite(value.usd) &&
    (!value.address || isKey(value.address))
  )
    saved = value
} catch {
  canStore = false
}
const historyOK = () => !!brief?.token?.ok && !!brief?.days?.ok
const isLive = () =>
  !!brief?.spot?.ok && brief.spot.data.at === priceAt && brief?.token?.ok && Date.now() - priceAt < 900000
const currentChain = () => !!chain && Date.now() - chain.at < 180000
const duration = () => (currentChain() ? chain.seconds : 604800)
const waitText = () => span(duration()) + (currentChain() ? '' : ' (published)')
const upgradeText = () =>
  !currentChain() ? 'Unchecked' : chain.upgradeAuthority ? 'Upgradeable' : 'Immutable'
const real = () => plan.type === 'wallet' && !!position
const whenActive = () => real() && !position.locked && position.end > 0
function same() {
  return (
    !!saved &&
    JSON.stringify(saved.plan) === JSON.stringify(plan) &&
    (!real() || position.owner === saved.address)
  )
}
function isKey(s) {
  return typeof s === 'string' && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)
}
function readStatus() {
  const ready = currentChain() && isLive() && historyOK()
  const label = checkRunning ? 'Checking sources…' : ready ? 'Sources checked' : 'Review data sources'
  return loading ? 'Reading Solana and CoinGecko…' : label
}
function refreshStatus() {
  if (tab === 'home') {
    $('#snapshot').textContent = 'Read-only on Solana'
    return
  }
  if (mActive) {
    $('#snapshot').textContent = stakeProducts[mActive].name + ' · Read-only on Solana'
    return
  }
  $('#snapshot').innerHTML =
    I('RefreshCw', 15) + readStatus() + (currentChain() ? ' at ' + stamp(chain.at) : '')
  const banner = $('#status')
  if (!banner) return
  let msg = []
  if (!currentChain())
    msg.push('Solana check unavailable. The published seven-day wait is shown for illustration.')
  else if (chain.seconds !== 604800)
    msg.push(
      'The on-chain period differs from Jupiter’s published seven days. Confirm with Jupiter before acting.',
    )
  if (!isLive())
    msg.push('Price unavailable or stale. Dollar values use the ' + stamp(priceAt) + ' reference quote.')
  if (!historyOK() || !isLive())
    msg.push(
      isLive()
        ? 'Market history unavailable. Historical scenarios use the Dec 14, 2026 reference series.'
        : 'The chart and scenarios use the Dec 14, 2026 reference series.',
    )
  if (currentChain() && changes(chain.prior, chain)?.length)
    msg.push('Staking settings changed since the previous read. Open Contract for details.')
  banner.innerHTML = loading
    ? note('Checking Solana and CoinGecko. Reference values may appear until checks finish.')
    : msg.length
      ? note(msg.join(' ') + ' ' + btn('refresh', 'Retry checks', 'RefreshCw', 'link'), 'warn', 'CircleAlert')
      : ''
}
async function fetchJSON(path, settings = {}) {
  const r = await fetch('/api/' + path, {
    ...settings,
    signal: AbortSignal.timeout(22000),
    cache: 'no-store',
  })
  if (!r.ok) throw new Error('Unavailable')
  return r.json()
}
async function load(manual = false) {
  if (checkRunning) return
  checkRunning = true
  refreshStatus()
  let next
  try {
    next = await fetchJSON('brief')
  } catch {}
  const first = loading
  loading = false
  checkRunning = false
  brief = next || null
  chain = next?.chain?.ok ? next.chain.data : null
  if (brief?.token?.ok && brief?.spot?.ok && Date.now() - brief.spot.data.at < 900000) {
    price = brief.spot.data.usd
    priceAt = brief.spot.data.at
  } else {
    price = capture.quote.usd
    priceAt = capture.quote.at
  }
  prices = historyOK() && isLive() ? brief.days.data : capture.prices
  for (const id of Object.keys(watchBook)) if (id !== mActive && !document.hidden) loadAsset(id)
  if (mActive) {
    if (tab === 'watch') alerts.refresh()
    if (!first) loadAsset(mActive)
    return
  }
  if (tab === 'home') board.refresh()
  if (tab === 'watch') alerts.refresh()
  // Preserve what the visitor is typing and never replace an open dialog.
  if (
    tab !== 'home' &&
    !dialog.open &&
    !document.querySelector('[aria-busy=true]') &&
    !document.activeElement?.matches('input,textarea,select') &&
    !$('#customQty') &&
    !$('#addressQuery') &&
    (!$('#qty') || !$('#scenario').hidden)
  )
    render(false)
  else {
    refreshStatus()
    showVerdict()
    if ($('.dataBar')) $('.dataBar').outerHTML = checkBar()
    if ($('#qty')) calculate()
    if ($('#customQty')) checkCustom()
    if ($('#stakingTerms')) $('#stakingTerms').innerHTML = productList()
    if (dialog.open && tab !== 'home') refreshOnClose = true
  }
  if (saved?.address && !document.hidden && (manual || first || tab === 'watch')) await readWatch()
  if (manual)
    notify(
      currentChain() && isLive()
        ? 'Sources checked. Cached readings keep their original time.'
        : 'One or more checks are unavailable.',
    )
}
function routeId(name) {
  if (mActive && name !== 'home' && (name !== 'watch' || watchBook[mActive]))
    return '#/' + routes[name] + '/' + mActive
  return '#/' + routes[name] + (picked && ['overview', 'contract', 'planner'].includes(name) ? '/jup' : '')
}
function readRoute() {
  const [name, product] = location.hash.slice(2).split('/')
  tab = Object.keys(routes).find((k) => routes[k] === name) || 'home'
  if (tab === 'home') board.select(product)
  mActive = tab !== 'home' && productKeys.includes(product) ? product : false
  if (tab === 'watch' && mActive && !watchBook[mActive]) mActive = false
  if (tab === 'watch' && !mActive && !saved) mActive = Object.keys(watchBook)[0] || false
  picked = !mActive && (product === 'jup' || (!['overview', 'contract', 'planner'].includes(tab) && picked))
  if (picked && !plan.qty && scenarios.jup) {
    plan = { ...scenarios.jup.plan }
    planDraft = scenarios.jup.planDraft || null
  }
  if (!picked) {
    plan = clean()
    position = null
  }
}
function go(name, push = true) {
  closePopup()
  requestId++
  if (name === 'home' || name === 'watch') remember()
  if (name === 'home' || picked) mActive = false
  if (name === 'watch' && !watchBook[mActive]) mActive = saved ? false : Object.keys(watchBook)[0] || false
  if (mActive) picked = false
  if (name === 'home') {
    board.select('daos')
    homeQuery = ''
    picked = false
    position = null
    plan = clean()
    planDraft = null
    draft = {}
    screenProduct = ''
  }
  tab = name
  if (tab === 'watch') alerts.refresh()
  if (push && location.hash !== routeId(tab)) history.pushState(null, '', routeId(tab))
  render()
}
window.onhashchange = () => {
  remember()
  closePopup()
  requestId++
  readRoute()
  render()
  openReplayRoute()
}
function selectProduct(target) {
  remember()
  plan = { ...(scenarios.jup?.plan || clean()) }
  position = null
  planDraft = scenarios.jup?.planDraft || null
  picked = true
  go(target)
}
function checkBar() {
  return `<div class="dataBar"><button data-act="sources">${I('Database', 16)}${currentChain() ? 'Solana slot ' + chain.slot : 'Solana unverified'}</button><button data-act="sources">${isLive() ? 'CoinGecko' : 'Reference price'} ${money(price, 6)} at ${stamp(priceAt)}</button>${btn('refresh', 'Refresh', 'RefreshCw', 'link')}</div>`
}
function render(top = true) {
  walletHeader()
  if (mActive) {
    paintAsset(top)
    return
  }
  const product = picked && ['overview', 'planner', 'contract'].includes(tab)
  document.body.classList.toggle('neutral', !product)
  document.body.dataset.page = tab
  document.title = 'Stake Brief | ' + navs[tab][1] + (product ? ' | Jupiter DAO' : '')
  $('#nav').innerHTML = navLinks()
  $('#homeTools').innerHTML = product ? '' : btn('help', 'How it works', 'CircleHelp', '')
  const pages = {
    home,
    overview: picked ? overview : overviewIndex,
    contract: picked ? contract : contractIndex,
    planner: picked && plan.goal && !unsupportedPosition() ? planner : setupPlan,
    watch: saved ? watch : watchSeed,
  }
  const heading = product
    ? productHead()
    : tab === 'planner'
      ? sectionHeading('Exit planner', 'Check a withdrawal date and see how price changes affect your goal.')
      : ''
  $('#main').innerHTML =
    (tab === 'watch' ? watchTabs() : '') +
    '<div id="status" role="status"></div>' +
    heading +
    (product ? checkBar() : '') +
    (product || (tab === 'watch' && saved) ? '<div id="decisionBox" aria-live="polite"></div>' : '') +
    pages[tab]()
  refreshStatus()
  if (tab === 'home') {
    board.refresh()
    $('#homeQuery').value = homeQuery
    lookup(publicKey(homeQuery.trim()))
    $('#lookup').onsubmit = (e) => {
      e.preventDefault()
      if (publicKey($('#homeQuery').value.trim())) readAddress($('#homeQuery'))
      else lookup(true)
    }
  }
  if ($('#checkMint'))
    $('#checkMint').onsubmit = (e) => {
      e.preventDefault()
      checkMint()
    }
  showVerdict()
  if ($('#qty')) calculate()
  if ($('#customQty')) checkCustom()
  chartEvents()
  if (top) {
    window.scrollTo(0, 0)
    enterPage()
  }
}
function reportFor(record, compact = false) {
  return addressCard(record, { esc, ext, btn, pair, stamp, clipped, money, explorer }, compact)
}
const readNames = { homeQuery: 'homeRead', query: 'matches', addressQuery: 'addressResult' }
function hostRead(input) {
  const id = readNames[input.id]
  const root = $('#' + id)
  if (input.id === 'homeQuery') return root
  return root?.querySelector('.readSlot')
}
async function readAddress(input) {
  const address = input?.value.trim()
  if (!publicKey(address)) return
  const root = hostRead(input)
  if (!root || root.getAttribute('aria-busy') === 'true') return
  root.hidden = false
  root.setAttribute('aria-busy', 'true')
  root.innerHTML = `<div class="readPending" role="status">${I('RefreshCw', 17)} Reading finalized Solana data…</div>`
  const marker = root.firstElementChild
  const data = await fetchJSON('inspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
  }).catch(() => null)
  if (!marker.isConnected || input.value.trim() !== address) return
  root.removeAttribute('aria-busy')
  root.innerHTML =
    data?.kind && data.address === address
      ? reportFor(data)
      : note(
          'Could not verify this account. Check the connection or try again shortly. ' +
            btn('inspectRefresh:' + address, 'Try again', 'RefreshCw', 'link'),
          'warn',
        )
}
function searchResult(raw, target, allowWallet = true) {
  const q = raw.trim()
  if (/^0x[0-9a-f]{40}$/i.test(q))
    return note('This looks like an EVM address. This lookup checks Solana mainnet only.', 'warn')
  if (!publicKey(q))
    return isKey(q)
      ? note('This address does not decode to a 32-byte Solana public key.', 'warn')
      : directoryMatches(raw, target, allowWallet)
  const matches = directoryMatches(raw, target, allowWallet)
  const home = !dialog.open && tab === 'home' && allowWallet
  return matches + (home ? '' : `<div class="readSlot" aria-live="polite"></div>`)
}
function directoryMatches(raw, target, allowWallet = true) {
  const q = raw.trim(),
    k = Object.keys(addrs).find((k) => addrs[k] === q)
  const search = q.toLowerCase()
  const profiles = allowWallet && target === 'overview' ? board.search(q) : ''
  const id = productKeys.find((id) => {
    const p = stakeProducts[id]
    return (
      search &&
      ([
        p.unit.toLowerCase(),
        p.name.toLowerCase(),
        p.id,
        id === 'sol' ? 'native sol staking' : p.id,
        id === 'sol' ? 'solana staking' : p.id,
      ].includes(search) ||
        [p.mint, p.state, p.program, p.programData].includes(q) ||
        (search.length >= 3 && p.name.toLowerCase().startsWith(search)))
    )
  })
  if (id) {
    const p = stakeProducts[id]
    return (
      profiles +
      line(
        (target === 'contract' ? 'assetContract:' : target === 'planner' ? 'assetPlan:' : 'assetOverview:') +
          id,
        p.icon,
        p.name,
        p.desc + ' on Solana',
        'View',
      )
    )
  }
  if (!q)
    return [
      line('product:' + target, 'BadgeCheck', 'Jupiter DAO', 'JUP governance staking on Solana'),
      assetRows(
        target === 'contract' ? 'assetContract' : target === 'planner' ? 'assetPlan' : 'assetOverview',
      ),
    ].join('')
  const match = [
    'jupiter dao governance staking',
    'jup',
    'jupiter dao staking',
    'jupiter-exchange-solana',
  ].some((t) => t.startsWith(q.toLowerCase()))
  if (k && ['escrow', 'wallet', 'holder'].includes(k))
    return line('public', 'Wallet', keys[k], 'Check the example wallet on Solana.')
  if (k || match)
    return (
      profiles +
      line(
        'product:' + target,
        'BadgeCheck',
        'Jupiter DAO',
        k ? keys[k] + ' matched, ' + short(k) : 'JUP governance staking on Solana',
        target === 'contract' ? 'Permissions' : 'View',
      )
    )
  if (profiles) return profiles
  if (publicKey(q)) return ''
  return note('No verified match. Check the full address or try a DAO or token name.', 'warn', 'CircleAlert')
}
function lookup(force = false) {
  homeQuery = $('#homeQuery').value
  $('[data-act="clearQuery"]').hidden = !homeQuery
  $('#results').hidden = !force && !homeQuery.trim()
  $('#products').hidden = !$('#results').hidden

  $('#results').innerHTML = $('#results').hidden ? '' : searchResult(homeQuery, 'overview')
  const panel = $('#homeRead')
  panel.hidden = true
  panel.removeAttribute('aria-busy')
  panel.innerHTML = ''
  if (publicKey(homeQuery.trim())) {
    if (!$('#results').innerHTML) $('#results').hidden = true
    if (force) readAddress($('#homeQuery'))
  } else if (force) $('#results').querySelector('button')?.focus()
}
function checkMint() {
  if ($('#addressResult [aria-busy=true]')) return
  const q = $('#addressQuery').value.trim(),
    k = Object.keys(addrs).find((k) => addrs[k] === q)
  $('#addressResult').innerHTML = !q
    ? note('Enter a token name or a complete address.', 'warn')
    : (k
        ? note(
            keys[k] + ' matches the recorded Jupiter address. This does not verify a website or transaction.',
            'pos',
            'CircleCheck',
          )
        : '') + searchResult(q, 'contract', false)
  if (publicKey(q)) readAddress($('#addressQuery'))
}
async function readPosition(address) {
  return fetchJSON('position', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
  })
}
async function lookupPosition(address, b) {
  const key = ++requestId
  b.disabled = true
  b.setAttribute('aria-busy', 'true')
  const old = b.innerHTML
  b.textContent = 'Checking escrow…'
  let pos
  try {
    pos = await readPosition(address)
  } catch {}
  if (key !== requestId || !b.isConnected) return
  b.disabled = false
  b.innerHTML = old
  b.removeAttribute('aria-busy')
  if (!pos || pos.error || !pos.held) {
    const msg = !pos
      ? 'Solana did not verify the position. Try again later.'
      : pos.error === 'invalid'
        ? 'Invalid public address.'
        : pos.error === 'missing'
          ? 'No matching Jupiter escrow found. A wallet balance alone does not prove a stake.'
          : 'No active stake in this escrow.'
    let box = b.parentElement.querySelector('.lookupResult')
    if (box) box.innerHTML = note(msg, 'warn')
    else notify(msg)
    return
  }
  position = pos
  planDraft = null
  picked = true
  plan = { ...clean(), type: 'wallet', qty: pos.held }
  go(tab === 'planner' ? 'planner' : 'overview')
}
const waitEnd = () => Date.now() + duration() * 1000
const clipped = (s) => s.slice(0, 5) + '…' + s.slice(-5)
const explorer = (s) => 'https://explorer.solana.com/address/' + s
function status(p) {
  if (p.frozen) return 'Token account frozen'
  if (p.partial)
    return units(p.partial) + ' JUP in partial withdrawal requests. Separate claim dates unverified.'
  if (p.locked) return 'Staked. No full withdrawal started.'
  if (!p.end) return 'No recorded claim date'
  return (p.end <= p.at ? 'Recorded cooldown ended ' : 'Claim from ') + stamp(p.end)
}
function steps(p) {
  return `<div class="custodyDiagram" aria-label="Custody path">${[
    ['owner', 'Wallet', 'Wallet', 'Authorized to withdraw'],
    ['escrow', 'LockKeyhole', 'Jupiter escrow', 'Records the staking terms'],
    ['holder', 'Vault', 'Token account', units(p.held) + ' JUP held'],
  ]
    .map(
      ([k, icon, name, value], i) =>
        `<div class="custodyStep"><span class="node">${I(icon, 22)}</span><div><h3>${name}</h3><p>${value}</p></div>${ext(explorer(p[k]), clipped(p[k]))}</div>`,
    )
    .join('')}</div>`
}

function situation(id) {
  const j = id === 'jup',
    watching = tab === 'watch'
  const w = watching ? (j ? saved : watchBook[id]) : null
  const inputs = w
    ? j
      ? w.plan
      : w
    : j
      ? planDraft && !plan.goal
        ? { ...plan, qty: +planDraft.qty, goal: +planDraft.goal, due: planDraft.due }
        : plan
      : watching
        ? {}
        : draft
  const holding = w ? (j ? watchRead : heldNow[id]) : j ? (real() ? position : null) : draft.holding
  const requiresCheck = w ? !!(w.address || w.account) : !!holding
  const data = j
    ? {
        seconds: currentChain() ? chain.seconds : null,
        quote: isLive() ? { asset: price, at: priceAt } : null,
      }
    : activeData(id)
  const yieldData = board.rate(id)
  const result = assessment({ id, plan: inputs, holding, requiresCheck, data, yieldData })
  const impact = w
    ? changeImpact(
        id,
        w,
        j ? (currentChain() ? chain : null) : id === 'sol' ? holding : data.pool,
        data.quote,
      )
    : null
  return { inputs, data, result, impact, requiresCheck, yieldData }
}
function verdict(id) {
  const { result: v, inputs: s, impact, yieldData, requiresCheck } = situation(id)
  if (!v)
    return s.fromCompare
      ? `<section class="verdict"><h3>${msolUnits(s.fromCompare.sol)} SOL · ${s.fromCompare.period} days</h3><p>${stakeRequests[id] || !(id in dataByProduct) ? 'Checking the pool conversion rate…' : 'Waiting for a current pool conversion. Refresh to retry, or enter your own token amount in the planner.'}</p></section>`
      : ''
  const source = s.scenario
  const days = breakEven(v.apy, activeData(id).pool?.fee)
  const scope = requiresCheck ? 'Public position' : s.type === 'sample' ? 'Example' : 'Hypothetical'
  const priceLine = Number.isFinite(v.value) ? money(v.value) : 'Unavailable'
  return `<section class="verdict ${v.warning ? 'caution' : ''}">
 <div class="decision"><div><small>${scope} · ${msolUnits(v.amount)} ${v.unit}</small><h2>${v.title}</h2>
 <p>${v.gap} ${v.timingText}</p></div>
 ${v.stay || v.restriction ? '' : `<dl><div><dt>${v.dateLabel}</dt><dd>${v.when ? dt(v.when, true) : 'Unknown'}</dd></div><div><dt>${id === 'jup' || id === 'sol' ? 'At current prices' : 'After exit fee'}</dt><dd>${priceLine}</dd></div></dl>`}
 </div>
 ${source ? `<details class="scenarioLine"><summary>${msolUnits(source.sol)} SOL · ${source.period} days · Conversion details</summary><p>Compare staking used ${msolUnits(source.rate)} SOL per ${v.unit} at ${stamp(source.at)}. Your deadline is separate from the withdrawal request.</p></details>` : ''}
 <div class="decisionNotes"><span>${v.earn} ${Number.isFinite(v.gain) && !v.restriction && Number.isFinite(days) ? 'Exit fee covered in about ' + days + ' days at that rate. ' : ''}${Number.isFinite(v.gain) ? ext('https://defillama.com/yields/pool/' + pools[id], 'DefiLlama · ' + stamp(yieldData.at)) : id === 'jup' ? btn('rewards', 'Estimate rewards', '', 'link') : ''}</span>${tab === 'watch' || tab === 'planner' ? btn('report', 'Share report', 'Share2', 'link') : ''}</div>
 ${impact ? `<div class="impactBox">${I('History', 20)}<div><strong>${impact.title}</strong><p>${impact.body}</p></div></div>` : ''}</section>`
}
function showVerdict(valid = true) {
  const box = $('#decisionBox')
  if (box) box.innerHTML = valid ? verdict(mActive || 'jup') : ''
}
function scenarioFor(id) {
  if (!draft.fromCompare) return
  const pool = activeData(id).pool,
    clock = activeData(id).clock
  if (!pool || pool.paused || !pool.rate || (id === 'jitosol' && clock?.epoch !== pool.epoch)) return
  const s = draft.fromCompare
  const qty = +(s.sol / pool.rate).toFixed(9)
  if (!validStake(qty)) return
  draft = {
    qty,
    goal: s.goal,
    due: s.due || '',
    hold: { period: s.period, until: Date.now() + s.period * day },
    scenario: { ...s, rate: pool.rate, at: pool.at },
  }
}
const scenarios = {}
function remember() {
  if (mActive && !draft.holding && validStake(draft.qty) && tab !== 'watch') scenarios[mActive] = { ...draft }
  if (picked && !real() && tab !== 'watch' && plan.type !== 'wallet' && (plan.qty || planDraft?.qty))
    scenarios.jup = { plan: { ...plan }, planDraft: planDraft ? { ...planDraft } : null }
}

function overview() {
  const info = real() ? status(position) : 'Start now to claim from ' + stamp(waitEnd())
  return `<div class="grid">
 <section class="card hero"><div class="heroInner">
 <div class="row lead">${plan.qty ? (real() ? 'Verified at ' + stamp(position.at) : plan.type === 'sample' ? 'Example position' : 'Hypothetical position') : 'Standard withdrawal'}</div>
 <div class="amount ${plan.qty >= 5000 ? 'long' : ''}">${plan.qty ? money(plan.qty * price) : span(duration())}</div>
 ${plan.qty ? btn(real() ? 'custody' : 'position', units(plan.qty) + ' JUP ' + I(real() ? 'Eye' : 'Pencil', 16), '', 'edit') : '<p>From request to claim</p>'}
 ${real() ? '<p>' + info + '</p>' : ''}
 <div class="actions">${primary(plan.qty ? 'planner' : 'position', (plan.qty ? 'Plan my exit' : 'Enter amount') + I('ArrowRight', 16))}${btn('withdraw', 'How to withdraw')}</div></div><div class="watermark" aria-hidden="true">${engraving()}</div></section>
 <section class="card price">${chart()}</section>
 <div class="col"><article class="card">${head('Staking terms', 'contract', 'View contract')}<div class="list">
 ${line('withdraw', 'Clock3', 'Withdrawal period', info, span(duration()))}
 ${line('rewards', 'Coins', 'Staking rewards', 'JUP from a shared pool, based on time and amount staked.', 'Quarterly')}
 ${line('upgrade', 'ShieldCheck', 'Can the rules change?', 'Jupiter has changed the withdrawal window before.', 'Yes')}
 ${line('custody', 'Vault', 'Where are the tokens?', real() ? 'Inspect the accounts that matched.' : 'Trace a dated public example.')}
 </div></article></div>
 <div class="col">${timeline()}<article class="card quick"><div class="list">${line('products', 'GitCompareArrows', 'Compare protocols', 'Four Solana staking products.')}${line('market', 'ChartLine', 'Holders & liquidity', 'Inspect JUP concentration and reserves.')}</div></article></div></div>`
}
function timeline() {
  const dif = currentChain() ? changes(chain.prior, chain) : null
  const title = !currentChain()
    ? 'Check unavailable'
    : !dif
      ? 'Current settings read'
      : dif.length
        ? 'Settings changed'
        : 'No change detected'
  return `<article class="card">${head('Contract time machine', 'history', 'View all')}<div class="timeline">
 ${eventRow('checks', currentChain() ? stamp(chain.at) : 'Solana', title, !dif ? 'Two distinct reads are needed for a comparison.' : dif.length ? dif.length + ' monitored fields changed.' : 'Matched the prior finalized read.', dif && !dif.length ? 'now' : '')}
 ${eventRow('replay', '24 Nov 2025', 'Withdrawal period shortened', '30 days to 7 days', 'then', 'Replay change')}
 </div></article>`
}
function contract() {
  let ready = currentChain(),
    yes = (k) => (ready ? (chain[k] ? 'Yes' : 'No') : 'Unknown')
  return `<div class="grid"><div class="col"><article class="card">${head('Contract permissions', 'sources', 'Evidence')}<div class="list">
 ${line('identity', 'BadgeCheck', 'Is this the official JUP mint?', 'Check the mint against the staking program and CoinGecko.', ready && brief?.token?.ok ? 'Matched' : 'Unverified')}
 ${line('mint', 'Coins', 'Can more JUP be minted?', 'SPL mint authority', yes('mintAuthority'))}
 ${line('freeze', 'LockKeyhole', 'Can the issuer freeze accounts?', 'Token account freeze authority', yes('freezeAuthority'))}
 ${line('upgrade', 'CodeXml', 'Can the program be replaced?', 'Staking program upgrade authority', yes('upgradeAuthority'))}
 ${line('replay', 'History', 'Can withdrawal terms change?', 'See the previous change on Solana.', 'Yes')}
 ${line('delegate', 'KeyRound', 'Who can move my tokens?', 'Escrow permissions and limitations')}
 ${line('fee', 'Percent', 'Does the mint charge a fee?', 'Original SPL Token Program', ready ? 'No' : 'Unknown')}
 </div></article><article class="card quick"><div class="list">${line('products', 'GitCompareArrows', 'Compare protocols', 'Compare exit rules for four staking options.')}</div></article></div>
 <div class="col"><article class="card quick"><div class="list">${line('custody', 'Vault', 'Token custody', real() ? 'Trace the selected wallet’s escrow.' : 'Follow a recorded public stake.')}${line('market', 'ChartLine', 'Holder concentration & liquidity', 'Compare JUP pools and balances.')}</div></article>${timeline()}<article class="card">${head('On-chain records')}<div class="list">${['mint', 'program', 'locker', 'governor', 'data'].map(addressLine).join('')}</div></article></div></div>`
}
function unsupportedPosition() {
  return real() && (position.partial || position.frozen || (!position.locked && !position.end))
}
let mActive = false,
  scanResult = null,
  walletOptions = [],
  walletBusy = false
const registry = getWallets()
const session = walletSession(registry, (address, reason) => {
  requestId++
  scanResult = null
  if (position?.owner === address) {
    position = null
    picked = false
    plan = clean()
    planDraft = null
  }
  if (draft.holding?.owner === address || draft.holding?.account === address) draft = {}
  closePopup()
  history.replaceState(null, '', routeId(tab))
  render(false)
  notify(reason)
})
function walletHeader() {
  for (const el of $$('.walletPanel [data-act=wallet]'))
    el.innerHTML = I('Wallet', 17) + (session.address ? 'View wallet results' : 'Connect wallet')
  for (const el of $$('.walletPanel [data-act=pasteWallet]')) el.hidden = !!session.address
  const button = $('#walletButton')
  button.innerHTML =
    I('Wallet', 18) + '<span>' + (session.address ? clipped(session.address) : 'Connect wallet') + '</span>'
  button.classList.toggle('connected', !!session.address)
  const cgLink = $('footer a')
  if (cgLink)
    cgLink.href =
      tab === 'home' ? 'https://www.coingecko.com/' : mActive ? stakeProducts[mActive].cg : urls.cg
}

function portfolioPanel(scan) {
  const { rows, total, oldest, partial, deadline } = portfolio(scan)
  if (!rows.length)
    return note(
      partial
        ? 'Some account checks failed. The portfolio total is unavailable.'
        : 'No staking positions found in the accounts checked.',
    )
  const slices = rows
    .map(({ id, value }) =>
      value && total ? `<i class="slice-${id}" style="width:${(100 * value) / total}%"></i>` : '',
    )
    .join('')
  const changesSeen = [],
    marketMoves = []
  for (const id of new Set(rows.map((r) => r.id))) {
    const w = id === 'jup' ? saved : watchBook[id],
      q = scan.markets?.[id]
    const match =
      w &&
      (id === 'jup'
        ? w.address && w.address === scan.position?.owner
        : id === 'sol'
          ? scan.native?.accounts?.some((a) => a.account === w.account)
          : w.account && w.account === scan.tokens?.[id]?.account)
    if (!match || !q || !rows.some((r) => r.id === id && r.value !== null)) continue
    const previous = id === 'jup' ? (w.reference ? null : w.usd) : w.quote?.asset
    const time = id === 'jup' ? w.priceAt : w.quote?.at
    if (previous > 0 && q.at >= time)
      marketMoves.push(
        productNames[id] + ' · ' + money((q.usd - previous) * (id === 'jup' ? w.plan.qty : w.qty)),
      )
  }
  for (const id of new Set(rows.map((r) => r.id))) {
    const w = id === 'jup' ? saved : watchBook[id]
    const h = id === 'sol' ? scan.native?.accounts?.find((a) => a.account === w?.account) : null
    if (
      (w?.address && w.address !== scan.position?.owner) ||
      (w?.account && id !== 'sol' && w.account !== scan.tokens?.[id]?.account)
    )
      continue
    const data = id === 'jup' ? (currentChain() ? chain : null) : id === 'sol' ? h : scan.states?.[id]
    const prior = id === 'jup' ? w?.chain : w?.baseline
    if (!prior || !data || data.slot <= prior.slot) continue
    const diff = id === 'jup' ? changes(prior, data) : policyChanges(prior, data)
    if (diff?.length) changesSeen.push(productNames[id] + ' · ' + diff.map((x) => x.label).join(', '))
  }
  return `<section class="portfolio"><small>${partial ? 'Partial market value' : 'Scanned position value'} · ${rows.length} position${rows.length === 1 ? '' : 's'}</small>
 <h2>${usd(total)}</h2>
 ${total ? `<div class="allocation" aria-hidden="true">${slices}</div>` : ''}
 ${rows.map((r) => `<div class="allocationRow"><i class="slice-${r.id}"></i><div><strong>${msolUnits(r.qty)} ${r.id === 'jup' ? 'JUP' : stakeProducts[r.id].unit}</strong><small>${r.label}</small></div><span>${usd(r.value)}</span></div>`).join('')}
 ${deadline ? `<p>Next recorded JUP claim · ${stamp(deadline)}</p>` : ''}
 ${marketMoves.length ? `<p>Price movement on saved amounts since saving · ${marketMoves.join(' · ')}</p><small>Balance changes may include transfers. Earned rewards aren’t independently verified.</small>` : ''}
 ${changesSeen.length ? note('Changed since saving · ' + changesSeen.join('. '), 'warn') : ''}
 ${partial ? '<small>Incomplete coverage. Unpriced positions and failed checks are excluded.</small>' : ''}
 <small>${oldest ? ext('https://www.coingecko.com/', 'CoinGecko') + ' · Oldest price ' + stamp(oldest) + '. ' : ''}Includes scanned stake accounts and liquid tokens before exit costs. Unstaked wallet JUP is excluded.</small></section>`
}

function walletView() {
  if (walletBusy)
    return [
      'Checking wallet',
      `<div class="progressScan" role="status">${I('RefreshCw', 24)}<span>${walletBusy === 'connect' ? 'Approve address access in your wallet.' : 'Checking public accounts on Solana…'}</span></div>${btn('close', 'Cancel')}`,
    ]
  const account = session.address
  if (scanResult) {
    const { position: p, tokens: t, address } = scanResult
    const active = account === address
    const record = scanResult.record
    const report = record ? reportFor(record, true) : ''
    if (
      record &&
      !['system', 'missing', 'stake', 'data', 'systemData'].includes(record.kind) &&
      !scanResult.position?.held &&
      !scanResult.native?.accounts?.length &&
      !scanResult.tokens?.msol?.amount &&
      !scanResult.tokens?.jitosol?.amount &&
      !active
    ) {
      return [
        'Address details',
        report +
          directoryMatches(address, 'contract') +
          btn('anotherWallet', 'Check another address', 'Search'),
      ]
    }
    const isEscrow = scanResult.error === 'escrow'
    let j = p?.held
      ? units(p.held) + ' JUP · ' + status(p)
      : p?.error === 'missing' || p?.held === 0
        ? 'No staked JUP found.'
        : 'Escrow check unavailable.'
    const direct = scanResult.direct
    return [
      'Wallet results',
      `<div class="between"><div><strong>${active ? 'Connected wallet' : isEscrow ? 'Public escrow' : direct ? 'Stake account' : 'Public address'}</strong><br>${ext(explorer(address), clipped(address))}</div>${btn('scanAgain', 'Rescan', 'RefreshCw', 'link')}</div>
  ${report ? `<details class="walletRead" ${!p?.held && !t?.msol?.amount && !t?.jitosol?.amount && !scanResult.native?.accounts?.length ? 'open' : ''}><summary>${record.wallet ? 'Address details and token holdings' : 'Address details'}</summary>${report}</details>` : ''}${portfolioPanel(scanResult)}<div class="walletRows">
  ${direct ? '' : p?.held ? line('useStake', 'LockKeyhole', 'Jupiter DAO', j, 'View') : mini('Jupiter DAO', j)}
  ${t ? '<small>' + units(t.jup.amount) + ' JUP in the wallet is excluded from the stake.</small>' : ''}
  ${isEscrow ? '' : otherResults()}
  </div>
  <small>${p?.slot ? 'Jupiter slot ' + p.slot + '. ' : ''}${t ? 'Token balances at slot ' + t.slot + ' · ' + stamp(t.at) + '. ' : ''}Checks cover Jupiter escrow, standard token accounts and native stake by withdrawal authority. Other accounts, DeFi deposits and withdrawal tickets are outside this scan.</small>
  ${btn('chooseManual', 'Browse staking products', 'Layers')}${active ? btn('disconnect', 'Disconnect wallet', '', 'link') : btn('anotherWallet', 'Check another address', '', 'link')}`,
    ]
  }
  if (account)
    return [
      'Connected wallet',
      `<p>${ext(explorer(account), clipped(account))}</p>${primary('scanAgain', 'Scan positions')}${btn('disconnect', 'Disconnect wallet')}`,
    ]
  walletOptions = session.list()
  return [
    'Find my positions',
    `<p>Connect a wallet or check any public Solana address. Staking checks cover Jupiter, mSOL, JitoSOL and native SOL.</p>
 ${walletOptions.length ? '<div class="walletRows">' + walletOptions.map((w, i) => line('connect:' + i, 'Wallet', esc(String(w.name).slice(0, 48)), 'Solana mainnet', 'Connect')).join('') + '</div>' : note('No compatible wallet detected here. Open this page in a browser with a Solana wallet extension, or use a public address below.')}
 <label class="field">Public Solana address<span class="input"><input id="walletInput" placeholder="Wallet, token or program address" autocomplete="off" spellcheck="false" autocapitalize="off" maxlength="64"></span></label>
 ${primary('scanInput', 'Check address ' + I('ArrowRight', 16))}
 ${btn('scanSample', 'Try a public example', 'Eye', 'link')}
 <small>Read-only. Checks send the public address to the configured Solana providers. Native stake discovery defaults to Solana’s public mainnet RPC. No signature or transaction. Never enter a private key.</small>`,
  ]
}
function openWallet() {
  show('wallet', true)
  trail = []
}
function walletMessage(text) {
  if (modeModal === 'wallet') $('#msg').textContent = text
}
async function scanWallet(address) {
  if (!publicKey(address)) {
    walletMessage('Enter a complete public Solana address.')
    return
  }
  const id = ++requestId
  scanResult = null
  trail = []
  walletBusy = 'scan'
  openWallet()
  let data
  try {
    data = await fetchJSON('scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ address }),
    })
  } catch {}
  if (id !== requestId || modeModal !== 'wallet') return
  walletBusy = false
  if (!data || data.error === 'invalid') {
    scanResult = null
    openWallet()
    walletMessage(
      data ? 'Invalid Solana public address.' : 'Could not check this address. Try again shortly.',
    )
    return
  }
  scanResult = { ...data, address }
  openWallet()
}
async function connectWallet(index) {
  const provider = walletOptions[index]
  if (!provider || walletBusy) return
  walletBusy = 'connect'
  openWallet()
  const id = ++requestId
  try {
    const address = await session.connect(provider)
    if (id !== requestId) return
    if (!address) throw Error()
    walletHeader()
    await scanWallet(address)
  } catch (e) {
    if (id !== requestId) return
    walletBusy = false
    openWallet()
    walletMessage(
      e.message === 'network'
        ? 'Choose a Solana mainnet account in your wallet.'
        : 'Connection was cancelled or unavailable. Try again or paste a public address.',
    )
  }
}
function walletAction() {
  return btn('wallet', session.address ? 'View wallet results' : 'Connect wallet', 'Wallet', 'btn primary')
}
function chooseProducts() {
  return `<div class="grid starter discoverPlan"><article class="card pad stack"><h2>Choose a staking product</h2><p>Plan with an amount you enter, or find a position in your wallet.</p>
 <div class="pickRows">
 ${productChoice('product:planner', J(42), 'Jupiter DAO', 'JUP · Governance staking', waitText())}
 ${assetRows('assetPlan')}
 </div>
 <div class="between">${link('products', 'Compare withdrawal rules')}${btn('samples', 'Try an example', '', 'link')}</div></article>
 <div class="col"><article class="card pad stack prep walletPanel">
 <div class="walletArt" aria-hidden="true"><span>${I('Wallet', 25)}</span><i></i>${J(40)}<i></i>${assetIcon('msol')}<i></i>${assetIcon('jitosol')}<i></i>${assetIcon('sol')}</div>
 <h2>Find my positions</h2><p>Check for staked JUP, mSOL, JitoSOL and native stake accounts. Choose a result to fill in your amount.</p>
 <div class="actions">${walletAction()}${!session.address ? btn('pasteWallet', 'Use public address') : ''}</div>
 <small>Read-only access. No signing or transfers.</small></article></div></div>`
}
function productChoice(action, icon, name, desc, period) {
  return `<button class="pickRow" data-act="${action}">${icon}<span><strong>${name}</strong><small>${desc}</small></span><span class="duration">${period}</span>${I('ChevronRight', 17)}</button>`
}
const msolUnits = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 9 })
const assetIcon = (id) =>
  '<span class="msolIcon ' + id + 'Icon" aria-hidden="true">' + I(stakeProducts[id].icon, 23) + '</span>'
const productKeys = Object.keys(stakeProducts)
const productNames = {
  jup: 'Jupiter DAO',
  ...Object.fromEntries(productKeys.map((id) => [id, stakeProducts[id].name])),
}
const fmtFee = (n) =>
  (n * 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) + '%'
const stakeWatchKey = 'stake-brief:staking:v1'
const watchBook = {},
  dataByProduct = {},
  stakeRequests = {},
  heldNow = {}
let draft = {},
  screenProduct = ''
try {
  const raw = JSON.parse(localStorage.getItem(stakeWatchKey) || '{}')
  for (const id of productKeys) {
    const w = raw[id]
    if (
      w &&
      Number.isFinite(w.at) &&
      validStake(w.qty) &&
      (!w.account || isKey(w.account)) &&
      (!w.owner || isKey(w.owner)) &&
      (!w.goal || validUSD(w.goal)) &&
      (!w.due || /^\d{4}-\d\d-\d\d$/.test(w.due))
    ) {
      const s = w.scenario
      if (
        !s ||
        ![30, 90, 365].includes(s.period) ||
        !['mean', 'apy'].includes(s.basis) ||
        ![s.rate, s.at, s.sol].every((v) => Number.isFinite(v) && v > 0)
      )
        delete w.scenario
      if (w.hold && (![30, 90, 365].includes(w.hold.period) || !Number.isSafeInteger(w.hold.until))) continue
      watchBook[id] = w
    }
  }
} catch {}
function validStake(n) {
  return Number.isFinite(n) && n > 0 && n <= 9000000 && +n.toFixed(9) === n
}
function watchCount() {
  return Object.keys(watchBook).length + Number(!!saved)
}
function watchTabs() {
  const bar = watchCount() ? alerts.strip() : ''
  if (watchCount() <= 1) return bar
  return (
    bar +
    '<div class="watchTabs">' +
    ['jup', ...productKeys]
      .filter((id) => (id === 'jup' ? saved || !mActive : watchBook[id]))
      .map((id) =>
        btn('assetWatch:' + id, productNames[id], '', 'btn ' + ((mActive || 'jup') === id ? 'primary' : '')),
      )
      .join('') +
    '</div>'
  )
}
function assetRows(to) {
  return productKeys
    .map((id) => {
      const p = stakeProducts[id]
      return productChoice(to + ':' + id, assetIcon(id), p.name, p.unit + ' · ' + p.desc, p.period)
    })
    .join('')
}
function assetLedger() {
  return productKeys
    .map((id) => {
      const p = stakeProducts[id],
        action = 'assetOverview:' + id
      return `<button class="productRow" data-act="${action}"><span class="row">${assetIcon(id)}<span><strong>${p.name}</strong><small>${p.desc}</small></span></span><span><small>Time to withdraw</small>${p.period}</span><span><small>Rewards</small>${id === 'sol' ? 'Per epoch' : 'In ' + p.unit + ' value'}</span><span><small>Staking program</small>${id === 'sol' ? 'Stake program' : id === 'msol' ? 'Marinade' : 'SPL Stake Pool'}</span><span class="link">View terms ${I('ArrowRight', 18)}</span></button>`
    })
    .join('')
}
function otherResults() {
  const { native, tokens: t, direct } = scanResult
  let s = ''
  if (!direct)
    for (const id of ['msol', 'jitosol']) {
      const h = t?.[id],
        p = stakeProducts[id]
      s +=
        h?.amount && !h.frozen
          ? line('useToken:' + id, p.icon, p.name, msolUnits(h.amount) + ' ' + p.unit + ' held', 'Plan')
          : mini(
              p.name,
              !h
                ? 'Token account check unavailable.'
                : h.frozen
                  ? 'Token account frozen.'
                  : 'No ' + p.unit + ' in the standard token account.',
            )
    }
  if (!native)
    s += mini('Native SOL', 'Account discovery unavailable. You can scan a stake account address directly.')
  else if (!native.accounts.length)
    s += mini('Native SOL', 'No stake accounts found with this withdrawal authority.')
  else {
    s += native.accounts
      .map((h, i) =>
        line(
          'useNative:' + i,
          'Landmark',
          'Native SOL · ' + clipped(h.account),
          msolUnits(h.amount) + ' SOL · ' + nativeLabel(h),
          'View',
        ),
      )
      .join('')
    if (native.count > native.accounts.length)
      s += '<small>Showing the first 50 of ' + native.count + ' accounts.</small>'
  }
  if (native) s += '<small>Native stake checked at slot ' + native.slot + '.</small>'
  return s
}
function nativeLabel(h) {
  return !h.delegated
    ? 'Undelegated'
    : h.deactivated !== null
      ? 'Deactivation recorded'
      : 'Delegation recorded'
}
function openAsset(id, page = 'planner', holding, comparison) {
  remember()
  if (!productKeys.includes(id)) return
  const owner = holding?.owner || scanResult?.address
  closePopup()
  position = null
  plan = clean()
  planDraft = null
  picked = false
  mActive = id
  screenProduct = id
  draft = holding
    ? { holding: { ...holding, owner }, qty: holding.amount }
    : comparison
      ? { fromCompare: comparison }
      : { ...scenarios[id] }
  go(page)
}
function clearProduct() {
  remember()
  closePopup()
  picked = false
  position = null
  plan = clean()
  planDraft = null
  mActive = false
  screenProduct = ''
  draft = {}
  go('planner')
}
function activeData(id = mActive) {
  const d = dataByProduct[id] || {},
    now = Date.now()
  const pool = d.pool && now - d.pool.at < 180000 ? d.pool : null
  const clock = d.clock && now - d.clock.at < 180000 ? d.clock : null
  const quote = d.quote && now - Math.min(d.quote.at, d.quote.solAt) < 900000 ? d.quote : null
  return { ...d, pool, clock, quote }
}
async function loadAsset(id) {
  if (!id || stakeRequests[id]) return
  const w = watchBook[id]
  const checkHolding = w?.account && !document.hidden
  stakeRequests[id] = true
  const [data, reading] = await Promise.all([
    fetchJSON('staking/' + id).catch(() => null),
    checkHolding
      ? fetchJSON('holding/' + id, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ address: id === 'sol' ? w.account : w.owner }),
        }).catch(() => null)
      : null,
    id !== 'sol' ? board.refresh(false, 'staking') : null,
  ])
  dataByProduct[id] = data
  if (checkHolding && watchBook[id] === w) heldNow[id] = reading?.holding || null
  stakeRequests[id] = false
  if (mActive !== id) return
  if (tab === 'watch' && watchBook[id]?.account && watchBook[id] !== w) {
    loadAsset(id)
    return
  }
  if (!dialog.open || modeModal === 'stakeReplay') paintAsset(false)
}
function assetHeading(id) {
  const p = stakeProducts[id]
  return `<div class="pageHead activeHead"><div><h1>${navs[tab][1]}</h1><button class="row assetTitle" data-act="browseAssets">${assetIcon(id)}${p.name} ${I('ChevronDown', 16)}</button></div>
 <div class="actions">${['overview', 'contract'].includes(tab) ? btn('report', 'Share report', 'Share2') : ''}${tab === 'planner' ? btn('chooseManual', 'Change product') : tab === 'watch' ? btn('reviewAsset', 'Review plan', 'Route', 'btn primary') : btn('assetPlan', 'Plan my exit', 'Route', 'btn primary')}${tab === 'watch' ? btn('removeAsset', 'Remove', 'Trash2') : btn('assetSources', 'Sources', 'FileText')}</div></div>`
}
function assetBar(id, d) {
  const p = stakeProducts[id]
  return `<div class="dataBar"><button data-act="assetSources">${I('Database', 16)}${id === 'sol' ? (d.clock ? 'Epoch ' + d.clock.epoch : 'Epoch unavailable') : d.pool ? 'Solana slot ' + d.pool.slot : 'Pool unavailable'}</button>
 ${d.quote ? ext(p.cg, 'CoinGecko ' + money(d.quote.asset) + ' · ' + stamp(d.quote.at)) : 'Price unavailable'}
 ${btn('liquidRefresh', 'Refresh', 'RefreshCw', 'link')}</div>`
}
function paintAsset(top) {
  const id = mActive,
    p = stakeProducts[id]
  if (!p) return
  if (screenProduct !== id) {
    screenProduct = id
    draft = { ...scenarios[id] }
  }
  scenarioFor(id)
  document.body.classList.add('neutral')
  document.body.dataset.page = tab
  document.title = 'Stake Brief | ' + navs[tab][1] + ' | ' + p.name
  $('#nav').innerHTML = navLinks()
  $('#homeTools').innerHTML = btn('help', 'How it works', 'CircleHelp', '')
  const d = activeData(),
    pending = !(id in dataByProduct)
  const preserve =
    !top &&
    !$('#comparePending') &&
    tab === 'planner' &&
    $('#liquidQty') &&
    $('#assetBody')?.dataset.product === id
  if (!preserve) {
    $('#main').innerHTML =
      assetHeading(id) +
      (tab === 'watch' ? watchTabs() : '') +
      '<div id="assetInfo"></div><div id="decisionBox" aria-live="polite"></div><div id="assetBody" data-product="' +
      id +
      '"></div>'
  }
  $('#assetInfo').innerHTML = pending ? note('Checking Solana and CoinGecko…') : assetBar(id, d)
  if (tab === 'planner') {
    if (!preserve)
      $('#assetBody').innerHTML = draft.fromCompare
        ? `<article class="card pad stack" id="comparePending"><h2>${msolUnits(draft.fromCompare.sol)} SOL · ${draft.fromCompare.period} days</h2><p>${pending ? 'Checking the conversion rate…' : 'A current pool conversion is unavailable. Retry or enter a token amount yourself.'}</p>${btn('liquidRefresh', 'Retry')}${btn('skipConversion', 'Enter token amount')}</article>`
        : assetPlanner(id)
    updateStakeEstimate()
  } else if (tab === 'watch') $('#assetBody').innerHTML = assetWatch(id, d)
  else if (tab === 'contract') $('#assetBody').innerHTML = assetContract(id, d)
  else $('#assetBody').innerHTML = assetOverview(id, d)
  if (tab !== 'planner') showVerdict()
  refreshStatus()
  if (top) {
    window.scrollTo(0, 0)
    enterPage()
    loadAsset(id)
  }
}
function withdrawText(id) {
  return {
    msol: 'Choose delayed unstaking in Marinade. Keep the ticket and return to claim SOL when it matures. Requests in the last two hours of an epoch can take another epoch. The published minimum is 1.0043 SOL.',
    jitosol:
      'In Jito, select delayed unstaking and confirm the amount. The pool moves stake into a stake account. After cooldown, return to claim SOL. Check the account status before withdrawing.',
    sol: 'Open the stake account in your wallet. Deactivate the delegation, wait until it is inactive, then withdraw with the authorized wallet. A lockup can delay withdrawal further.',
  }[id]
}
function exitGuide(id) {
  const p = stakeProducts[id]
  return `<article class="card pad stack"><h2>How to withdraw</h2><p>${withdrawText(id)}</p>${evidence(p.docs, id === 'sol' ? 'Solana stake accounts' : p.name + ' guide')}${link('assetContract:' + id, 'Check permissions')}</article>`
}
function assetOverview(id, d) {
  const p = stakeProducts[id],
    n = id === 'sol',
    h = draft.holding
  return `<div class="grid starter"><div class="col">
 <article class="card pad stack prep"><h2>${h ? msolUnits(h.amount) + ' ' + p.unit : p.period}</h2>
 <p>${h ? 'Position checked ' + stamp(h.at) : n ? 'Deactivation takes effect at epoch boundaries. It can take multiple epochs.' : 'Estimated wait for a new delayed exit. Timing varies with Solana epochs.'}</p>
 ${h && d.quote ? pair('Market value', money(h.amount * d.quote.asset)) : ''}
 ${id !== 'sol' ? pair('Delayed withdrawal fee', d.pool ? fmtFee(d.pool.fee) : 'Unverified') : ''}
 <div class="actions">${btn('wallet', 'Find my positions', 'Wallet')}${link('assetPlan', 'Calculate an exit')}</div></article>
 <article class="card pad stack"><h2>Where rewards come from</h2><p>${n ? 'Delegated SOL earns protocol rewards based on validator performance and commission. Eligible rewards compound in the stake account.' : id === 'msol' ? 'Validator staking rewards accrue in the SOL represented by each mSOL. There is no separate reward claim.' : 'Staking and MEV rewards accrue in the SOL represented by JitoSOL. The conversion rate can change.'}</p>
 <p>${n ? 'Validator commission, network activity and lockups affect the outcome.' : 'Pool fees, validator performance and program upgrades can change your return.'}</p>
 ${link('assetSources', 'Review the evidence')}</article></div><div class="col">${exitGuide(id)}${replayCard(id)}${priceHistory(id, d)}</div></div>`
}
function priceHistory(id, d) {
  const rows = d.history
  if (!rows?.length)
    return '<article class="card pad stack"><h2>Market history</h2><p>Daily CoinGecko prices unavailable.</p></article>'
  const ys = rows.map((r) => r[1]),
    lo = Math.min(...ys),
    hi = Math.max(...ys)
  return `<article class="card pad stack"><h2>${stakeProducts[id].unit} price history</h2>
 <svg class="historyChart" viewBox="0 0 400 96" role="img" aria-label="Daily USD prices from ${money(ys[0])} to ${money(ys.at(-1))}"><path d="M0 47H400" stroke="var(--line)" stroke-dasharray="3 4"/><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${ys.map((y, i) => (i * 400) / (ys.length - 1) + ',' + (90 - (84 * (y - lo)) / (hi - lo || 1))).join(' ')}"/></svg>
 <div class="between"><small>${dt(rows[0][0])} · ${money(ys[0])}</small><small>${dt(rows.at(-1)[0])} · ${money(ys.at(-1))}</small></div>
 <small>Daily UTC prices from ${ext(stakeProducts[id].cg, 'CoinGecko')}. Market moves are separate from contract changes.</small></article>`
}
function recordLink(k, v) {
  return pair(k, v && isKey(v) ? ext(explorer(v), clipped(v)) : 'None')
}
function nativeDetails(h) {
  if (!h) return note('Scan a public wallet or stake account to check delegation, authorities and lockups.')
  return `<div>${recordLink('Stake account', h.account)}${recordLink('Stake authority', h.staker)}${recordLink('Withdraw authority', h.owner)}${recordLink('Validator vote account', h.vote)}
 ${pair('Delegation', nativeLabel(h))}${pair('Deactivation epoch', h.deactivated ?? 'None')}${pair('Time lock', h.unlock ? stamp(h.unlock) : 'None')}${pair('Epoch lock', h.lockEpoch || 'None')}</div><small>Slot ${h.slot} · ${stamp(h.at)}</small>`
}
function assetContract(id, d) {
  const p = stakeProducts[id],
    pool = d.pool,
    n = id === 'sol'
  return `<div class="grid starter"><div class="col"><article class="card pad stack"><h2>${n ? 'Stake authorities' : 'Contract permissions'}</h2>
 ${
   n
     ? nativeDetails(draft.holding)
     : !pool
       ? note('Live permissions unavailable. Check the linked records.', 'warn')
       : `<div>
 ${pair('Mint and pool identity', d.verified ? 'Matched with CoinGecko' : 'Solana only')}${recordLink('Mint authority', pool.mintAuthority)}${recordLink('Freeze authority', pool.freezeAuthority)}${recordLink('Program upgrade authority', pool.upgrade)}${recordLink('Pool manager', pool.admin)}
 ${id === 'msol' ? recordLink('Pause authority', pool.pauseAuthority) + pair('Paused', pool.paused ? 'Yes' : 'No') + pair('Reward fee parameter', fmtFee(pool.rewardFee)) : ''}
 ${pair('Delayed withdrawal fee', fmtFee(pool.fee))}${pair('Deployment slot', pool.deployed)}</div>`
 }
 <p>${n ? 'The stake authority manages delegation. The withdrawal authority controls withdrawals once stake is inactive and lockups permit.' : 'The mint authority can issue pool tokens. Upgrade authority can replace program code. An address alone does not identify its controller.'}</p>
 ${btn('wallet', 'Inspect a position', 'Wallet')}</article></div><div class="col">
 ${replayCard(id)}<article class="card pad stack"><h2>On-chain records</h2><div>${recordLink('Program', p.program)}${n ? '' : recordLink('Mint', p.mint) + recordLink('Pool state', p.state) + recordLink('Program data', p.programData)}</div>${link('assetSources', 'Sources and timestamps')}</article>
 ${n ? '' : `<article class="card pad stack"><h2>Latest comparison</h2>${assetDiff(pool?.prior, pool)}<small>Open the exit planner to save a personal baseline.</small></article>`}
 </div></div>`
}
function assetDiff(prev, now) {
  if (!now) return note('Current check unavailable. No comparison.', 'warn')
  const diff = policyChanges(prev, now)
  if (!diff) return note('Waiting for a later verified slot. Refresh after the next check.')
  const val = (k, v) =>
    v === null
      ? 'None'
      : k === 'fee' || k === 'rewardFee'
        ? fmtFee(v)
        : k === 'unlock' && v
          ? stamp(v)
          : esc(v)
  return (
    note(
      diff.length ? 'Monitored settings changed.' : 'No change in monitored settings.',
      diff.length ? 'warn' : 'pos',
    ) +
    '<small>Slots ' +
    prev.slot +
    ' to ' +
    now.slot +
    ' · ' +
    stamp(now.at) +
    '</small>' +
    diff
      .map(
        (x) =>
          '<div class="difference"><strong>' +
          x.label +
          '</strong><p>' +
          val(x.k, x.before) +
          ' → ' +
          val(x.k, x.after) +
          '</p></div>',
      )
      .join('')
  )
}
const eventTitles = {
  jitosol: 'A new wait for stake deposits',
  sol: 'The network cooldown limit fell',
  msol: 'Delayed unstake fee doubled',
}
function replayCard(id) {
  const c = archivedEvents[id]
  const description = {
    msol: '0.10% to 0.20% of the SOL being unstaked.',
    jitosol:
      'Jito added a 10-hour hold when converting a stake account to JitoSOL. Existing JitoSOL balances were unaffected.',
    sol: 'Solana reduced the network limit from 25% to 9%. See when this can extend a cooldown.',
  }[id]
  return `<article class="card pad stack"><h2>Contract time machine</h2><small>Historical replay · ${c ? dt(c.at, true) : 'Feb 4, 2026'}</small><h3>${eventTitles[id]}</h3><p>${description}</p>${link(id === 'msol' ? 'feeReplay' : 'stakeReplay', 'Replay change')}</article>`
}
function openReplayRoute() {
  if (/^#\/contract\/(sol|jitosol)\/replay$/.test(location.hash)) show('stakeReplay')
}
function eventProof(id, c) {
  const tx = (x, label) => evidence('https://explorer.solana.com/tx/' + x.signature, label, 'Slot ' + x.slot)
  const proof =
    id === 'jitosol'
      ? tx(c.before, 'Direct deposit before the change') +
        tx(c.setup, 'Interceptor setup') +
        tx(c, 'Deposit authority switch') +
        tx(c.after, 'Deposit after the change') +
        evidence('https://www.jito.network/docs/jitosol/user-guides/interceptor/', 'Jito claim rules') +
        evidence(
          'https://forum.jito.network/t/jip-9-adopt-interceptor-liquidity-defense/444',
          'JIP-9 rationale',
          'Nov 11, 2024',
        )
      : evidence(explorer(c.feature), 'Activation account', 'Epoch ' + c.epoch) +
        evidence('https://explorer.solana.com/block/' + c.slot, 'Activation block', dt(c.at, true)) +
        evidence(
          'https://github.com/solana-labs/solana/blob/master/sdk/program/src/stake/state.rs#L22-L30',
          'Solana rate constants',
          '25% and 9%',
        ) +
        evidence(
          'https://github.com/solana-labs/solana/blob/master/sdk/program/src/stake/state.rs#L671-L683',
          'Cooldown calculation',
          'Protocol code',
        ) +
        evidence(
          explorer('SysvarStakeHistory1111111111111111111111111'),
          'Stake history account',
          'Captured slot ' + c.observedSlot,
        ) +
        evidence(stakeProducts.sol.docs, 'Withdrawal guide')
  return `<details class="eventProof"><summary>Review evidence</summary><small>${id === 'jitosol' ? 'The pool changed its stake deposit authority on January 31. Setup occurred a day earlier.' : 'The feature account records the activation slot. The rates come from the protocol code. The archived stake history sample is in the source package.'}</small>${proof}</details>`
}
function replayContext() {
  const id = mActive,
    c = archivedEvents[id]
  const qty = tab === 'watch' ? watchBook[id]?.qty : draft.qty
  const amount = validStake(qty) ? qty : 10
  const label = validStake(qty) ? (tab === 'watch' ? 'Saved amount' : 'Selected amount') : 'Example amount'
  return { id, c, amount, label }
}
function jitoClaimHTML(amount, c, hours) {
  const r = earlyClaim(amount, hours, c)
  return `<div class="between"><span>Early claim fee</span><strong>${fmtFee(r.rate)}</strong></div>
 <div class="claimTrack" aria-hidden="true"><i style="width:${r.rate * 100}%"></i></div>
 <div class="between"><span>Fee</span><strong>${msolUnits(r.fee)} JitoSOL</strong></div>
 <div class="between"><span>You receive</span><strong>${msolUnits(r.received)} JitoSOL</strong></div>`
}
function nativeImpactHTML(amount, c, scenario) {
  const x = cooldownExample(amount, scenario, c)
  const actual = scenario === 'observed'
  const row = (label, value) =>
    `<div class="between"><span>${label}</span><strong>${msolUnits(value)} SOL</strong></div><div class="timeRail"><i style="width:${(100 * value) / amount}%"></i></div>`
  return `<p>${actual ? 'Recorded demand · Epoch ' + c.observedEpoch : 'Hypothetical high demand'}<br>${(x.demand * 100).toFixed(actual ? 3 : 0)}% of effective network stake deactivating.</p>
 <h3>Stake cooled after one boundary</h3>
 ${row('Old rule', x.before)}${row('New rule', x.after)}
 <p>${actual ? 'Both limits covered the recorded demand. The lower limit makes no difference in this example.' : msolUnits(x.remaining) + ' SOL would still be cooling under the new limit. Later epochs depend on network demand.'}</p>`
}
function eventView() {
  const { id, c, amount, label } = replayContext()
  const j = id === 'jitosol'
  const dates = `<small>Historical replay · ${stamp(c.at)} · Slot ${c.slot}</small>`
  const before = j ? 'Direct delivery' : c.before * 100 + '% per epoch',
    after = j ? c.seconds / 3600 + '-hour hold' : c.after * 100 + '% per epoch'
  const explanation = j
    ? 'Jito began holding newly minted JitoSOL from stake account deposits to protect pool liquidity. This didn’t add a wait to existing JitoSOL, direct SOL deposits or withdrawals.'
    : 'This limit applies across Solana. When many holders deactivate at once, each stake can take longer to cool. The percentages aren’t a fee or a personal withdrawal limit.'
  const sim = j
    ? `<label for="claimHour" class="between">Claim after <output id="hourLabel" for="claimHour">5 hours</output></label>
 <input type="range" aria-label="Hours after stake account deposit" id="claimHour" min="0" max="10" step="1" value="5" aria-valuetext="5 hours">
 <div class="between"><small>Immediately</small><small>10 hours</small></div>
 <div class="simResult" id="eventResult" aria-live="polite">${jitoClaimHTML(amount, c, 5)}</div>
 <small>Illustration for a new conversion. The fee falls from 10% to zero over 10 hours. Waiting gives the full amount.</small>`
    : `<div class="segment" role="group" aria-label="Network conditions">
 <button data-act="pressure:observed" aria-pressed="true" class="on">Recorded epoch</button>
 <button data-act="pressure:stress" aria-pressed="false">High demand</button></div>
 <div class="simResult" id="eventResult" aria-live="polite">${nativeImpactHTML(amount, c, 'observed')}</div>
 <small>Both calculations assume the same fully active stake at deactivation. This later epoch illustrates the rule. Actual availability depends on stake status and lockups.</small>`
  return `${dates}<div class="changePair"><div><small>Before</small><strong>${before}</strong></div>${I('ArrowRight', 18)}<div><small>After</small><strong>${after}</strong></div></div>
 <p>${explanation}</p><section class="eventSim"><h3>${label} · ${msolUnits(amount)} ${stakeProducts[id].unit}</h3>${sim}</section>
 ${eventProof(id, c)}${link('assetPlan', 'View withdrawal steps')}`
}
function adjustClaim(input) {
  const hours = Number(input.value),
    { amount, c } = replayContext()
  const label = hours + ' hour' + (hours === 1 ? '' : 's')
  input.setAttribute('aria-valuetext', label)
  $('#hourLabel').textContent = label
  $('#eventResult').innerHTML = jitoClaimHTML(amount, c, hours)
}
function setPressure(value) {
  const { amount, c } = replayContext()
  for (const button of $$('#dialog [data-act^="pressure:"]')) {
    const match = button.dataset.act === 'pressure:' + value
    button.classList.toggle('on', match)
    button.setAttribute('aria-pressed', String(match))
  }
  $('#eventResult').innerHTML = nativeImpactHTML(amount, c, value)
}
function replayBody(d, qty) {
  const c = d.change
  if (!c) return note('The archived transaction could not be loaded.', 'warn')
  const amount = validStake(qty) ? qty : 1,
    rate = d.pool?.rate,
    impact = replayFee(amount, rate, c)
  return `<small>Historical replay · ${stamp(c.at)} · Slot ${c.slot}</small>
 <div class="feeBars">${[
   ['Before', c.before],
   ['After', c.after],
 ]
   .map(
     ([label, fee]) =>
       `<div class="between"><strong>${label}</strong><strong>${fmtFee(fee)}</strong></div><div class="timeRail"><i style="width:${(100 * fee) / c.after}%"></i></div>`,
   )
   .join('')}</div>
 <p>Existing mSOL holders starting a new delayed unstake paid an extra 0.10% of the gross SOL amount. This comparison doesn’t reprice earlier tickets.</p>
 ${impact ? `<div>${pair(validStake(qty) ? 'Selected amount' : 'Example', msolUnits(amount) + ' mSOL')}${pair('Old fee', msolUnits(impact.before) + ' SOL')}${pair('New fee', msolUnits(impact.after) + ' SOL')}${pair('Extra fee', msolUnits(impact.difference) + ' SOL')}${d.quote ? pair('Extra cost at today’s SOL price', money(impact.difference * d.quote.sol)) + '<small>' + ext(stakeProducts.sol.cg, 'CoinGecko SOL') + ' · ' + stamp(d.quote.solAt) + '</small>' : ''}</div><small>Illustration using the same conversion rate on both sides, checked ${stamp(d.pool.at)}. The original rate is not assumed.</small>` : note('Live conversion unavailable. The difference is 0.001 SOL per gross SOL.')}
 ${evidence('https://explorer.solana.com/tx/' + c.signature, 'Finalized change', 'Feb 4, 2026')}${evidence(msolDocs, 'Withdrawal guide')}${link('assetPlan', 'View withdrawal steps')}`
}
function assetPlanner(id) {
  const p = stakeProducts[id],
    h = draft.holding,
    n = id === 'sol'
  return `<div class="grid starter assetGrid"><div class="col">
 <article class="card pad stack"><h2>Plan a withdrawal</h2>
 ${h ? note('Public account ' + ext(explorer(h.account), clipped(h.account)) + ' · ' + stamp(h.at) + ' · ' + msolUnits(h.amount) + ' ' + p.unit + (n ? ' · ' + nativeLabel(h) : ' held.')) : btn('wallet', session.address ? 'View wallet results' : 'Find a wallet position', 'Wallet')}
 ${field('liquidQty', n ? 'Stake amount' : 'Amount to withdraw', draft.qty || '', p.unit, 'number', n && h ? 'readonly' : 'placeholder="Amount"')}
 ${n ? '' : `<label class="field">Request withdrawal<select id="liquidWait">${[0, 30, 90, 365].map((n) => `<option value="${n}" ${(draft.hold?.period || 0) === n ? 'selected' : ''}>${n ? 'Hold ' + n + ' days, then withdraw' : 'Withdraw today'}</option>`).join('')}</select></label>`}
 <div class="two">${field('liquidGoal', 'USD target, optional', draft.goal || '', 'USD', 'number', 'placeholder="Amount"')}${field('liquidDue', 'Needed by, optional', draft.due || '', '', 'date', 'min="' + dateKey(Date.now()) + '" max="2099-12-31"')}</div>
 <div id="mValue"></div><div class="actions">${btn('saveAsset', watchBook[id] ? 'Update watch' : 'Save watch', 'Bookmark', 'btn primary')}${link('assetContract:' + id, n ? 'Stake details' : 'View contract')}</div>
 <small>${n && !h ? 'A hypothetical plan assumes a delegated stake with no lockup. Scan a stake account address to check its actual state.' : 'Save this plan to track terms and set up optional alerts.'}</small>
 </article><div id="scenarioAsset"></div></div><div class="col">
 <article id="liquidResult" class="card pad stack prep" aria-live="polite"></article>${exitGuide(id)}${replayCard(id)}</div></div>`
}
function updateStakeEstimate() {
  if (!$('#liquidQty') || !mActive) return
  const id = mActive,
    p = stakeProducts[id],
    d = activeData(id),
    { pool, quote, clock } = d
  const n = id === 'sol',
    h = draft.holding,
    qty = +$('#liquidQty').value,
    goal = $('#liquidGoal'),
    due = $('#liquidDue')
  draft.qty = qty
  draft.goal = +goal.value
  draft.due = due.value
  const bad =
    $('#liquidQty').validity.badInput || ($('#liquidQty').value && !validStake(qty))
      ? 'Use a positive amount with up to nine decimals.'
      : h && qty > h.amount
        ? 'Amount exceeds the checked balance.'
        : goal.validity.badInput || (goal.value && !validUSD(+goal.value))
          ? 'Check the dollar target.'
          : due.value && !due.validity.valid
            ? 'Choose today or a later date.'
            : ''
  const can = validStake(qty) && !bad
  showVerdict(can)
  const v = can ? situation(id).result : null
  const timing = v?.timing
  $('[data-act=saveAsset]').disabled = !v || !!v.restriction
  $('#mValue').innerHTML = bad
    ? note(bad, 'warn')
    : h && Date.now() - h.at > 180000
      ? note(
          'Scan this position again to refresh the saved balance. ' + btn('wallet', 'Scan again', '', 'link'),
          'warn',
        )
      : quote
        ? `<p>${can ? money(qty * quote.asset) + ' at ' : ''}${money(quote.asset)} per ${p.unit}</p><small>${ext(p.cg, 'CoinGecko')} · ${stamp(quote.at)}</small>`
        : '<small>CoinGecko price unavailable.</small>'
  $('#liquidResult').innerHTML = !(id in dataByProduct)
    ? note('Checking Solana…')
    : !v
      ? note(bad || 'Enter an amount to see the estimate.')
      : v.restriction
        ? note(v.restriction, 'warn')
        : `<h2>${v.dateLabel} · ${dt(v.when, true)}</h2>
 <div class="epochLine"><div class="between"><strong>Current epoch ${clock.epoch}</strong><strong>${Math.floor(timing.progress)}% through</strong></div><div class="rail"><div class="stretch" style="width:${timing.progress}%"></div></div><small>Estimated epoch ${timing.epoch} · ${stamp(v.when)}</small></div>
 <p>${n ? v.timingText : (draft.hold ? 'Request ' + stamp(v.request) + '. Uses today’s epoch length and no rewards during cooldown. ' : 'Request today. ') + (timing.extra ? 'Includes an extra epoch near the two-hour cutoff. ' : '') + 'Confirm the actual claim time with the protocol.'}</p>
 <div>${draft.hold ? pair('Estimated rewards', msolUnits(v.gain) + ' SOL') : ''}${!n ? pair('Exit fee', msolUnits(v.fee) + ' SOL') : ''}${pair(n ? 'Stake amount' : 'Estimated SOL after fee', msolUnits(v.net) + ' SOL')}${Number.isFinite(v.value) ? pair('At the quoted SOL price', money(v.value)) : ''}${Number.isFinite(v.margin) ? pair('Compared with target', money(v.margin)) : ''}${due.value ? pair('Timing', v.late ? 'After target date' : n ? 'Possible, unconfirmed' : 'By target date') : ''}</div>
 ${pool ? '<small>1 ' + p.unit + ' ≈ ' + pool.rate.toFixed(6) + ' SOL · ' + fmtFee(pool.fee) + ' fee · ' + stamp(pool.at) + '</small>' : ''}
 ${quote ? '<small>' + ext(stakeProducts.sol.cg, 'CoinGecko SOL') + ' ' + money(quote.sol) + ' · ' + stamp(quote.solAt) + '</small>' : ''}
 <small>UTC estimates exclude network costs${n ? ', rent adjustments and future rewards' : ', rent and future rate changes'}.</small>`
  const span = timing?.at ? Math.max(1, Math.ceil((timing.at - Date.now()) / day)) : 0
  const r = d.history ? returns(d.history, span) : []
  $('#scenarioAsset').innerHTML =
    timing && quote && r.length
      ? `<article class="card pad stack"><h2>What if prices move?</h2><p>Market value of ${msolUnits(qty)} ${p.unit} if a past ${span}-day price move repeated.</p>
 <div>${[
   ['Lowest', Math.min(...r.map((x) => x.r))],
   ['Most recent', r.at(-1).r],
   ['Highest', Math.max(...r.map((x) => x.r))],
 ]
   .map(([label, v]) => pair(label + ' · ' + pc(v), money(qty * quote.asset * (1 + v))))
   .join('')}</div>
 <small>${r.length} periods · ${dt(d.history[0][0], true)} to ${dt(d.history.at(-1)[0], true)} · ${ext(p.cg, 'CoinGecko')}. Historical scenarios only. Excludes exit fees.</small></article>`
      : priceHistory(id, d)
}
function saveAsset() {
  const id = mActive,
    d = activeData(),
    h = draft.holding
  const baseline = id === 'sol' ? h : d.pool
  if (
    !situation(id).result?.when ||
    !validStake(draft.qty) ||
    (id !== 'sol' && !baseline) ||
    (h && Date.now() - h.at > 180000)
  ) {
    notify('Refresh the position before saving.')
    return
  }
  const entry = {
    qty: draft.qty,
    scenario: draft.scenario,
    hold: draft.hold,
    goal: draft.goal,
    due: draft.due,
    owner: h?.owner,
    account: h?.account,
    at: Date.now(),
    baseline: baseline ? { ...baseline, prior: null } : null,
    quote: d.quote,
    amount: h?.amount,
  }
  try {
    localStorage.setItem(stakeWatchKey, JSON.stringify({ ...watchBook, [id]: entry }))
  } catch {
    notify('Unable to save on this device.')
    return
  }
  watchBook[id] = entry
  alerts.sync()
  heldNow[id] = h
  go('watch')
  notify('Watch saved on this device')
}
function assetWatch(id, d) {
  const w = watchBook[id],
    p = stakeProducts[id],
    n = id === 'sol'
  if (!w)
    return `<article class="card pad stack"><h2>No saved ${p.unit} watch</h2>${link('assetPlan', 'Plan a withdrawal')}</article>`
  const h = heldNow[id],
    reading = h && Date.now() - h.at < 180000 ? h : null,
    base = n ? reading : d.pool
  const price = d.quote?.asset
  const diff = price && w.quote && d.quote.at >= w.quote.at ? (price - w.quote.asset) * w.qty : null
  return `<div class="grid starter"><div class="col"><article class="card pad stack">
 <h2>${msolUnits(w.qty)} ${p.unit}</h2><small>${w.account ? 'Public account ' + ext(explorer(w.account), clipped(w.account)) : 'Hypothetical watch'} · Saved ${stamp(w.at)}</small>
 <div class="balance"><small>Market value of saved units</small><div class="metric">${price ? money(price * w.qty) : 'Unavailable'}</div></div>
 ${w.account ? (reading ? note(msolUnits(reading.amount) + ' ' + p.unit + ' checked · ' + stamp(reading.at) + (reading.amount !== w.amount ? ' Balance changed.' : '') + (reading.frozen ? ' Token account frozen.' : '')) : note('Position check pending or unavailable.', 'warn')) : ''}
 <div>${pair('Market price contribution', diff === null ? 'Unavailable' : money(diff))}${w.goal ? pair('Target', money(w.goal)) : ''}${w.due ? pair('Needed by', dt(w.due, true)) : ''}
 ${!n && base && w.baseline ? pair('Change in SOL per token', msolUnits(base.rate - w.baseline.rate)) : ''}</div>
 <small>Price movement uses the saved token amount. Changes in balance and redemption rate are separate.</small>
 </article>${priceHistory(id, d)}</div>
 <div class="col"><article class="card pad stack"><h2>${n ? 'Stake monitoring' : 'Contract monitoring'}</h2>
 ${n && !w.account ? note('This plan has no stake account. Scan a stake account to monitor its authorities and delegation.') : assetDiff(w.baseline, base)}
 ${w.baseline && !n ? pair('Saved withdrawal fee', fmtFee(w.baseline.fee)) + pair('Latest withdrawal fee', base ? fmtFee(base.fee) : 'Unavailable') : ''}
 ${btn('liquidRefresh', 'Refresh checks', 'RefreshCw')}${link('assetContract:' + id, 'Inspect permissions')}
 <small>Checks every two minutes while visible and on return. Closed-tab alerts require the local server.</small></article>
 ${replayCard(id)}</div></div>`
}
function assetDialog(name) {
  const id = mActive,
    p = stakeProducts[id],
    d = activeData()
  if (name === 'browseAssets')
    return [
      'Staking products',
      productChoice(
        'product:' + (tab === 'watch' ? 'overview' : tab),
        J(42),
        'Jupiter DAO',
        'JUP · Governance staking',
        waitText(),
      ) + assetRows(tab === 'contract' ? 'assetContract' : tab === 'planner' ? 'assetPlan' : 'assetOverview'),
    ]
  if (!p) return
  if (name === 'stakeReplay' && archivedEvents[id]) return [eventTitles[id], eventView()]
  if (name === 'feeReplay' && id === 'msol')
    return ['Delayed unstake fee doubled', replayBody(d, tab === 'watch' ? watchBook[id]?.qty : draft.qty)]
  if (name === 'assetSources' || name === 'sources')
    return [
      p.name + ' sources',
      `<p>Terms reviewed December 14, 2026. Solana account data and CoinGecko prices refresh separately.</p>${evidence(p.docs, 'Withdrawal guide')}${evidence(explorer(p.program), 'Solana program', d.pool ? stamp(d.pool.at) : 'Explorer')}${p.state ? evidence(explorer(p.state), 'Pool state', d.pool ? stamp(d.pool.at) : 'Unavailable') : ''}${evidence(p.cg, 'CoinGecko · ' + p.id, d.quote ? stamp(d.quote.at) : 'Unavailable')}${evidence('https://solana.com/docs/rpc/http/getepochinfo', 'Solana epoch', d.clock ? stamp(d.clock.at) : 'Unavailable')}`,
    ]
  if (name === 'saveAsset')
    return [
      watchBook[id] ? 'Replace this watch?' : 'Save a watch',
      `${pair(p.name, msolUnits(draft.qty) + ' ' + p.unit)}<p>${draft.holding ? 'Saving includes the public account for future RPC checks.' : 'This is a hypothetical plan.'} Saved in this browser. On the local version, optional alerts sync reminder dates and watched native stake addresses to your local server.</p>${primary('confirmAsset', 'Save to my watch')}${btn('close', 'Cancel')}`,
    ]
  if (name === 'removeAsset')
    return [
      'Remove saved watch?',
      `<p>Remove the ${p.unit} watch from this browser? Your stake is untouched.</p>${primary('deleteAsset', 'Remove watch')}${btn('close', 'Cancel')}`,
    ]
}
function setupPlan() {
  if (!picked) return chooseProducts()
  if (unsupportedPosition())
    return `<section class="card pad stack"><h2>Individual check needed</h2><p>${status(position)} The standard simulation may not apply to this position.</p>${btn('custody', 'View custody')}${btn('sample', 'Open hypothetical plan')}</section>`

  const qty = real() ? position.held : planDraft?.qty || plan.qty || ''
  return `<div class="grid starter"><article class="card pad stack"><h2>Plan a withdrawal</h2>
 <div class="between"><div class="row indexAsset">${J(38)}<strong>Jupiter DAO · JUP</strong></div>${btn('chooseManual', 'Change product', '', 'link')}</div>
 ${real() ? note('Verified escrow · ' + stamp(position.at)) : btn('wallet', session.address ? 'View wallet results' : 'Find a wallet position', 'Wallet')}
 ${field('customQty', 'Staked amount', qty, 'JUP', 'number', real() ? 'readonly' : 'placeholder="Amount"')}
 <div id="customValue" class="small"></div>
 <div class="two">${field('customGoal', 'Target value', planDraft?.goal || '', 'USD', 'number', 'placeholder="Amount"')}${field('customDate', 'Needed by', planDraft?.due || '', '', 'date', 'min="' + dateKey(Date.now()) + '" max="2099-12-31"')}</div>
 <div class="actions">${primary('setCustom', 'Calculate plan ' + I('ArrowRight', 17))}${btn('samples', 'Try an example', '', 'link')}</div>
 <small>Times use UTC. You receive tokens and must claim them yourself.</small></article>
 <div class="col"><article class="card pad stack prep">${I('CalendarClock', 36)}<h2>Will it be ready in time?</h2><div id="guide"></div><p>${whenActive() ? 'A full request is on record. Set your goal to model the remaining wait.' : 'Compare staying staked with a partial or full exit, then see how past price moves would affect your goal.'}</p></article>
 <article class="card pad stack"><h3>Compare the rules first</h3>${link('products', 'Compare withdrawal rules')}</article></div></div>`
}
function validate(el) {
  const n = +el.value
  if (el.type === 'date') return el.value && el.validity.valid ? '' : 'Choose a date from today through 2099.'
  if (['goal', 'customGoal'].includes(el.id))
    return validUSD(n) ? '' : 'Enter a positive dollar amount with up to two decimal places.'
  if (el.id === 'part' && n >= +$('#qty').value) return 'Choose less than your total stake, or use Full exit.'
  return validQty(n) ? '' : 'Use up to six decimal places, above zero and below one billion JUP.'
}
function markInvalid(el) {
  const msg = validate(el)
  let output = el.closest('label').querySelector('.invalid')
  if (!output) {
    output = document.createElement('span')
    output.className = 'invalid'
    output.setAttribute('role', 'alert')
    el.closest('label').append(output)
  }
  output.textContent = msg
  output.hidden = !msg
  el.setAttribute('aria-invalid', String(!!msg))
}
function checkCustom() {
  const qty = $('#customQty'),
    goal = $('#customGoal'),
    due = $('#customDate')
  $('[data-act="setCustom"]').disabled = !![qty, goal, due].find(validate)
  $('#customValue').textContent = validQty(+qty.value)
    ? money(+qty.value * price) + ' at ' + money(price, 6) + ' per JUP, CoinGecko. ' + stamp(priceAt)
    : 'Enter the JUP amount you want to model.'
  $('#guide').innerHTML = whenActive() ? note(status(position)) : waitDiagram(Date.now(), waitEnd(), null)
  planDraft = { qty: qty.value, goal: goal.value, due: due.value }
  if (!real() && validQty(+qty.value)) plan.qty = +qty.value
  showVerdict(!validate(qty) && [goal, due].every((f) => !f.value || !validate(f)))
}
function waitDiagram(start, end, goal) {
  const overdue = goal != null && goal < 0
  const fraction =
    goal == null
      ? 100
      : Math.max(0, Math.min(100, ((end - start) / Math.max(1, end - start + goal * day)) * 100))
  const progress = overdue ? 100 : Math.round(fraction)
  const mark = overdue ? Math.max(0, Math.min(100, 100 + ((goal * day) / (end - start)) * 100)) : 100
  return `<div class="trackDiagram"><div class="between"><strong>${dt(start)}</strong><span>${span(Math.round((end - start) / 1000))} to claim</span><strong>${dt(goal > 0 ? end + goal * day : end)}</strong></div>
 <div class="rail" aria-hidden="true"><div class="stretch" style="width:${progress}%"></div>${goal !== null ? '<i class="target" style="left:' + mark + '%"></i>' : ''}</div>
 <div class="between"><small>Request</small><small>${goal > 0 ? 'Target date' : overdue ? 'Claim after target' : 'Claim'}</small></div></div>`
}
function planner() {
  return `<div class="grid plan"><div class="col"><article class="card pad stack">
 <div class="between"><h2>Withdrawal simulation</h2>${btn('reset', real() ? 'New example' : 'Start over', 'RotateCcw', 'link')}</div>
 ${
   whenActive()
     ? note('A full request is on record. The date comes from the escrow.')
     : `<div class="segment">${[
         ['stay', 'Stay staked'],
         ['partial', 'Partial exit'],
         ['full', 'Full exit'],
       ]
         .map(([k, t]) => btn('mode:' + k, t, '', plan.mode === k ? 'on' : ''))
         .join('')}</div>`
 }
 ${field('qty', real() ? 'Verified JUP amount' : 'Hypothetical stake', plan.qty, 'JUP', 'number', real() ? 'readonly' : '')}
 ${plan.mode === 'partial' ? field('part', 'Amount to withdraw', plan.part, 'JUP') : ''}
 <div class="two">${field('goal', 'Target value', plan.goal, 'USD')}${field('due', 'Needed by', plan.due, '', 'date', 'min="' + dateKey(Date.now()) + '" max="2099-12-31"')}</div>
 <div id="impact"></div><div class="actions">${btn('save', saved ? 'Update watch' : 'Save watch', 'Bookmark', 'btn primary')}${btn('withdraw', 'How to withdraw')}</div></article>
 <article class="card pad stack" id="scenario"></article></div>
 <div class="col"><article class="card" id="result" aria-live="polite"></article><article class="card">${head('Before you withdraw')}<div class="list">${line('rewards', 'Coins', 'Reward claims', 'Check eligibility and timing.')}${line('replay', 'History', 'What changed?', 'Review the 30-day and 7-day windows.')}</div></article></div></div>`
}
function calculate() {
  let bad = $$('.plan input').find(validate)
  $('#scenario').hidden = !!bad
  $('[data-act="save"]').disabled = !!bad
  if (bad) {
    showVerdict(false)
    $('#impact').innerHTML = ''
    $('#result').innerHTML = '<div class="pad"><h2>Check your inputs</h2><p>' + validate(bad) + '</p></div>'
    return
  }
  plan.qty = +$('#qty').value
  plan.goal = +$('#goal').value
  plan.due = $('#due').value
  if ($('#part')) plan.part = +$('#part').value
  showVerdict()
  const end = whenActive() ? position.end : null,
    begin = end ? position.start : Date.now()
  const v = project(plan, price, begin, duration(), end)
  const stay = plan.mode === 'stay',
    diff = v.days,
    d = Math.abs(diff)
  const msg = stay
    ? 'No withdrawal scheduled.'
    : diff === 0
      ? 'The claim falls on your deadline. Allow time to claim.'
      : d + ' day' + (d === 1 ? '' : 's') + (diff > 0 ? ' before your deadline.' : ' after your deadline.')
  $('#impact').innerHTML = note(
    stay
      ? 'Voting power stays in place. Check reward eligibility with Jupiter.'
      : plan.mode === 'partial'
        ? units(plan.qty - plan.part) +
          ' JUP stays staked. Voting power drops immediately for the amount you unstake.'
        : end && end <= Date.now()
          ? 'This recorded cooldown has ended. Confirm the current status on Jupiter.'
          : 'Voting power falls during the wait. Jupiter pauses reward claims until the cooldown ends or you cancel.',
  )
  $('#result').innerHTML =
    `<div class="answer"><div class="row">${I('CalendarClock')}${stay ? 'No request' : end ? 'Recorded claim date' : 'Earliest estimated claim'}</div><div class="metric">${stay ? 'Still staked' : dt(v.when, true)}</div>${stay ? '' : waitDiagram(begin, v.when, diff)}<small>${stay ? 'You remain exposed to price changes.' : stamp(v.when) + (end ? ' from the escrow' : ' assuming a request now')}</small></div>
 <div class="pad stack">${note(msg, !stay && diff > 0 ? 'pos' : 'warn', !stay && diff > 0 ? 'CircleCheck' : 'Clock3')}
 <div>${pair(stay ? 'Staked value' : 'Estimated value', money(v.value))}${pair('Your target', money(plan.goal))}${pair('Required price per JUP', money(v.floor, v.floor < 0.001 ? 8 : 4))}</div>
 <p>${stay ? 'Value shown for the whole stake.' : Math.abs(v.delta) < 0.005 ? 'The price just meets your target before costs.' : v.delta > 0 ? `You’re <b>${money(v.delta)} above</b> your goal. A ${((v.delta / v.value) * 100).toFixed(2)}% price drop would use that margin.` : `You’re <b>${money(-v.delta)} below</b> your goal at this price.`}</p>
 ${!stay && v.when > Date.now() ? btn('calendar', 'Add claim reminder', 'CalendarPlus') : ''}<small>Withdrawal returns JUP. Dollar estimates exclude fees, conversion and future rewards.</small></div>`
  const n = Math.max(1, Math.ceil((end ? Math.max(0, end - Date.now()) : duration() * 1000) / day)),
    weeks = returns(prices, n)
  if ((end && end < Date.now()) || !weeks.length) {
    $('#scenario').innerHTML = note(
      end && end < Date.now()
        ? 'The waiting period has elapsed. Verify the claim on Jupiter.'
        : 'No complete historical window of this length.',
    )
    return
  }
  const xs = weeks.map((x) => x.r)
  const rows = [
    ['Lowest', Math.min(...xs)],
    ['Most recent', xs.at(-1)],
    ['No change', 0],
    ['Highest', Math.max(...xs)],
  ]
  $('#scenario').innerHTML =
    `<div class="between"><h2>What if prices move?</h2>${btn('method', 'Method', 'Info', 'link')}</div><p>Value of ${units(v.amount)} JUP if a past ${n}-day move repeated.</p>
 <div>${rows.map(([label, r]) => `<div class="scenarioRow"><span>${label}</span>${pill(pc(r), r < 0 ? 'neg' : r > 0 ? 'pos' : '')}<strong>${money(v.value * (1 + r))}</strong><div class="barTrack"><i style="--portion:${(100 * (1 + r)) / (1 + Math.max(0, ...xs))}%"></i></div></div>`).join('')}</div><small>${weeks.length} overlapping periods, ${dt(prices[0][0], true)} to ${dt(prices.at(-1)[0], true)}. ${ext(urls.cg, 'CoinGecko')} Historical scenarios only. Future values can fall outside this range.</small>`
}
function savePlan() {
  if (!validPlan(plan)) return
  saved = {
    plan: { ...plan },
    at: Date.now(),
    usd: price,
    priceAt,
    reference: !isLive(),
    chain: currentChain() ? { ...chain, prior: null } : null,
    address: real() ? position.owner : null,
    end: whenActive() ? position.end : null,
  }
  watchRead = real() ? position : null
  try {
    localStorage.setItem(watchKey, JSON.stringify(saved))
    canStore = true
  } catch {
    canStore = false
  }
  monitorMode = 'check'
  if (canStore) alerts.sync()
  go('watch')
  notify(canStore ? 'Watch saved in this browser' : 'Saved for this session only')
}
async function readWatch() {
  const addr = saved?.address
  if (!addr) return
  let result
  try {
    result = await readPosition(addr)
  } catch {}
  if (saved?.address !== addr) return
  watchRead = result?.owner ? result : { error: true }
  if (tab === 'watch' && !dialog.open) render(false)
}
function diffView(prev) {
  const dif = currentChain() ? changes(prev, chain) : null
  if (!dif)
    return note(
      'A verified baseline and a fresh Solana read are needed. No comparison available.',
      'warn',
      'CircleAlert',
    )
  if (chain.slot <= prev.slot)
    return note('Waiting for a later finalized read. This page checks again while open.')
  return `${note(dif.length ? 'Settings changed since the earlier read.' : 'No change in the monitored settings.', dif.length ? 'warn' : 'pos', dif.length ? 'CircleAlert' : 'CircleCheck')}
 <small>${stamp(prev.at)} to ${stamp(chain.at)}</small>
 ${dif.map((x) => `<section class="difference"><h3>${x.label}</h3><p>${x.k === 'seconds' ? span(x.before) : esc(x.before ?? 'None')} → ${x.k === 'seconds' ? span(x.after) : esc(x.after ?? 'None')}</p></section>`).join('')}`
}
function timeBars() {
  return `<figure class="timeBars" aria-label="The former 30-day wait and the new 7-day wait shown to scale"><div class="between"><span>Before</span><strong>30 days</strong></div><div class="timeRail"><i></i></div><div class="between"><span>After</span><strong>7 days</strong></div><div class="timeRail reduced"><i></i></div><figcaption>23 days less to wait</figcaption></figure>`
}
function monitoring() {
  const replay = monitorMode === 'replay',
    p = saved.plan
  const gap = (t) => {
    const v = (Date.parse(p.due) - Date.parse(dateKey(t))) / day
    return v === 0
      ? 'On date'
      : Math.abs(v) + (Math.abs(v) === 1 ? ' day ' : ' days ') + (v > 0 ? 'early' : 'late')
  }
  const before = saved.at + 30 * day,
    after = saved.at + 7 * day
  return `<article class="card pad stack"><h2>Contract monitoring</h2><div class="segment">${btn('monitor:check', 'Since saving', '', replay ? '' : 'on')}${btn('monitor:replay', 'Historical replay', '', replay ? 'on' : '')}</div>
 ${replay ? `<h3>November 2025 rule change</h3>${timeBars()}<p>Illustration for a new request on ${dt(saved.at, true)} against your target of ${dt(p.due, true)}.</p><div>${pair('30 days, ' + dt(before, true), gap(before))}${pair('7 days, ' + dt(after, true), gap(after))}</div>${link('replay', 'Review the original transaction')}` : `${diffView(saved.chain)}${!saved.chain && currentChain() ? btn('baseline', 'Start monitoring now') : ''}${link('checks', 'Inspect latest checks')}`}
 ${btn('refresh', 'Refresh checks', 'RefreshCw')}<small>Checks while this tab is visible and on return. Closed-tab alerts require the local server. Only the listed fields are compared.</small></article>`
}
function watchSeed() {
  return (
    sectionHeading('My watch', 'Keep a plan in this browser and review changes to your stake.') +
    `<div class="grid starter"><article class="card pad stack prep watchStart"><div class="watchSketch" aria-hidden="true">${I('Bookmark', 28)}${I('Bell', 23)}${I('Check', 14)}</div><h2>No saved position yet</h2><p>Save a plan to compare your target and staking terms with new checks.</p><div class="actions">${goPlan()}${btn('samples', 'Use an example')}</div></article><article class="card pad stack"><h2>How checks work</h2><p>This tab checks Solana while visible. Return here to see the latest changes or replay the November 2025 rule change.</p>${link('checks', 'Inspect contract checks')}${link('replay', 'Replay the rule change')}</article></div>`
  )
}
function watch() {
  const p = saved.plan,
    n = p.mode === 'partial' ? p.part : p.qty,
    baseline =
      p.mode === 'stay' ? null : saved.end || (saved.chain ? saved.at + saved.chain.seconds * 1000 : null)
  const change = (price - saved.usd) * p.qty
  return (
    sectionHeading(
      'My watch',
      'Saved ' + stamp(saved.at) + (canStore ? ' on this device.' : ' for this session.'),
    ) +
    `<div class="grid"><div class="col"><article class="card pad stack"><div class="between"><div class="row">${J(44)}<div><h2>Jupiter DAO</h2><small>${saved.address ? 'Public wallet ' + clipped(saved.address) : 'Hypothetical watch'}, ${units(p.qty)} JUP</small></div></div>${btn('remove', 'Remove', 'Trash2', 'muted')}</div>
 <div class="balance"><small>Value of the saved amount</small><div class="metric">${money(price * p.qty)}</div><p>${ext(urls.cg, 'CoinGecko')} at ${stamp(priceAt)}</p></div>
 ${saved.address ? (watchRead?.owner ? note(units(watchRead.held) + ' JUP verified at ' + stamp(watchRead.at) + '. ' + status(watchRead) + (watchRead.held !== p.qty ? ' Balance differs from the saved amount.' : '')) : note(watchRead?.error ? 'Position could not be verified. Your saved amount may have changed.' : 'Rechecking the saved public address.')) : ''}
 <div>${pair('Saved request estimate', baseline ? dt(baseline, true) : 'No verified estimate')}${pair('Target', money(p.goal) + ' by ' + dt(p.due, true))}${pair('Amount to withdraw', p.mode === 'stay' ? 'None' : units(n) + ' JUP')}${pair('New request now', currentChain() ? dt(waitEnd(), true) : 'Unverified')}</div>
 <small>Hypothetical dates assume you request first. A saved plan never starts a withdrawal.</small><div class="actions">${primary('openPlan', 'Review plan ' + I('ArrowRight', 16))}${btn('receipt', 'Saved receipt', 'ReceiptText')}</div></article>
 <article class="card pad stack"><h2>What moved the value?</h2>${pair('Price movement on saved units', saved.reference || !isLive() || priceAt < saved.priceAt ? 'Unavailable' : money(change))}${pair('Rewards and transfers', 'Unverified')}<small>Uses the saved token amount at both prices. This excludes changes in balance.</small></article></div><div class="col">${monitoring()}${timeline()}</div></div>`
  )
}
function identityStatus() {
  return currentChain() && brief?.token?.ok
    ? note(
        'The Solana staking mint matches CoinGecko and the recorded Jupiter address.',
        'pos',
        'CircleCheck',
      )
    : note('The complete mint match is unavailable. This is the recorded address.', 'warn')
}

function reportText(id, personal = false) {
  const { result: v, data, impact, inputs, yieldData } = situation(id)
  const j = id === 'jup',
    p = stakeProducts[id]
  const list = ['Stake Brief · ' + productNames[id], 'Snapshot · ' + stamp(Date.now()), '']
  if (personal && v) {
    list.push('Illustrative plan · ' + msolUnits(v.amount) + ' ' + v.unit, v.title, v.timingText)
    if (inputs.goal) list.push('Target ' + money(inputs.goal))
    if (inputs.scenario)
      list.push(
        'Starting SOL · ' +
          msolUnits(inputs.scenario.sol) +
          ' · Conversion ' +
          msolUnits(inputs.scenario.rate) +
          ' SOL per unit at ' +
          stamp(inputs.scenario.at),
      )
    if (inputs.hold && v.request) list.push('Planned request · ' + stamp(v.request))
    if (Number.isFinite(v.fee)) list.push('Exit fee · ' + msolUnits(v.fee) + ' SOL')
    if (inputs.due) list.push('Needed by ' + dt(inputs.due, true) + ' UTC')
    if (v.when) list.push(v.dateLabel + ' · ' + stamp(v.when))
    if (Number.isFinite(v.net))
      list.push(
        'Estimated proceeds · ' + msolUnits(+v.net.toFixed(9)) + ' ' + v.netUnit + ' · ' + usd(v.value),
      )
    list.push(v.gap, v.earn)
    if (impact) list.push('Compared with the saved watch', impact.title, impact.body)
    list.push('')
  }
  if (j) {
    list.push(
      'JUP mint · ' + addrs.mint,
      'Program · ' + upgradeText(),
      'Standard wait · ' + waitText(),
      currentChain() ? 'Solana slot ' + chain.slot + ' · ' + stamp(chain.at) : 'On-chain check unavailable',
      'Request an unstake, wait for the recorded date and claim manually on Jupiter.',
      'Quarterly rewards vary. Historical replay · the standard wait fell from 30 to 7 days on Nov 24, 2025.',
      urls.jup,
      urls.tx,
      explorer(addrs.program),
    )
  } else {
    list.push(withdrawText(id))
    if (id !== 'sol') {
      list.push(
        data.pool
          ? 'Delayed exit fee · ' +
              fmtFee(data.pool.fee) +
              ' · Solana slot ' +
              data.pool.slot +
              ' · ' +
              stamp(data.pool.at)
          : 'Pool fee unavailable',
      )
      if (data.pool?.paused) list.push('Pool paused')
      if (yieldData && Date.now() - yieldData.at < 36 * 3600000) {
        const basis = inputs.scenario?.basis || 'mean',
          apy = yieldData[basis]
        const days = breakEven(apy, data.pool?.fee)
        if (Number.isFinite(apy))
          list.push(
            (basis === 'mean' ? '30-day mean APY' : 'Latest APY') +
              ' · ' +
              apy.toFixed(2) +
              '% · ' +
              stamp(yieldData.at),
            'DefiLlama · https://defillama.com/yields/pool/' + pools[id],
          )
        if (Number.isFinite(days) && !data.pool?.paused)
          list.push(
            'Rewards could cover the exit fee in ' +
              days +
              ' days at a constant APY before cooldown or network costs.',
          )
      }
    } else
      list.push(
        data.clock ? 'Solana epoch ' + data.clock.epoch + ' · ' + stamp(data.clock.at) : 'Epoch unavailable',
      )
    list.push('Historical replay · ' + eventTitles[id], p.docs, explorer(p.state || p.program))
  }
  const q = data.quote
  list.push(
    '',
    q
      ? 'CoinGecko · ' + (j ? 'JUP' : p.unit) + ' ' + money(q.asset, 6) + ' · ' + stamp(q.at)
      : 'Current price unavailable',
    j ? urls.cg : p.cg,
  )
  if (!j && id !== 'sol' && q)
    list.push('SOL ' + money(q.sol, 4) + ' · ' + stamp(q.solAt), stakeProducts.sol.cg)
  list.push(
    '',
    'Estimates exclude network costs, price changes and rewards during cooldown. No withdrawal was initiated.',
  )
  return list.join('\n')
}
function reportDialog() {
  const id = mActive || 'jup'
  const allow = !!situation(id).result && !$('#decisionBox')?.matches(':empty')
  return [
    'Share staking report',
    `<p>Review the snapshot before sharing. Wallet and personal account addresses are always excluded.</p>
 ${allow ? '<label class="reportOpt"><input type="checkbox" id="personalReport">Include my amount, dates, target and estimate</label>' : ''}
 <textarea id="reportText" aria-label="Report preview" readonly rows="11">${esc(reportText(id))}</textarea>
 <div class="actions">${typeof navigator.share === 'function' ? btn('nativeShare', 'Share', 'Share2', 'btn primary') : ''}${btn('copyReport', 'Copy text', 'Copy')}${btn('downloadReport', 'Save report', 'Download')}</div>
 <small>Save a standalone HTML file to read offline or print to PDF. Recheck terms before acting.</small>`,
  ]
}
function exportReport() {
  const text = $('#reportText').value
  const sections = text
    .split('\n\n')
    .map(
      (group) =>
        '<section>' +
        group
          .split('\n')
          .map((s) => {
            const url = s.match(/https:\/\/[^\s]+$/)?.[0]
            return (
              '<p>' +
              (url
                ? esc(s.slice(0, -url.length)) + '<a href="' + esc(url) + '">' + esc(url) + '</a>'
                : esc(s)) +
              '</p>'
            )
          })
          .join('') +
        '</section>',
    )
    .join('')
  download(
    'Stake-Brief-' + (mActive || 'jup') + '-' + dateKey(Date.now()) + '.html',
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Stake Brief · ${productNames[mActive || 'jup']}</title><style>body{max-width:720px;margin:auto;padding:4vw;font:16px/1.45 system-ui;color:#101f3b}section{border-bottom:1px solid #c6d1e0;padding:18px 0;break-inside:avoid}p{margin:6px 0;overflow-wrap:anywhere}p:first-child{font-weight:600}section:first-child p:first-child{font:36px Georgia}a{color:#244bc4}</style><main>${sections}</main></html>`,
    'text/html',
  )
}

function permissions(name) {
  const mint = name === 'mint',
    v = currentChain() ? (mint ? chain.mintAuthority : chain.freezeAuthority) : null
  return [
    mint ? 'Supply permissions' : 'Freeze permissions',
    `${!currentChain() ? note('Live check unavailable.', 'warn') : v ? note('An authority is present.', 'warn') + ext(explorer(v), 'View authority') : note('No authority set on the JUP mint.', 'pos', 'CircleCheck')}
 <p>${mint ? 'An active mint authority could issue additional tokens. Previously issued tokens can still enter circulation.' : 'An active freeze authority can freeze a token account. Staking rules can separately restrict withdrawals.'}</p>${evidence(addr('mint'), 'JUP mint', currentChain() ? stamp(chain.at) : 'Unchecked')}${btn('upgrade', 'Check staking permissions', 'ShieldCheck')}`,
  ]
}
function popup(name) {
  if (name === 'alertSettings') return alerts.dialog()
  if (name === 'report' || name === 'share') return reportDialog()
  const extra =
    board.panel(tab === 'home' && name === 'sources' ? 'exploreSources' : name) || assetDialog(name)
  if (extra) return extra
  const q = plan.qty
  switch (name) {
    case 'wallet':
      return walletView()
    case 'samples':
      return [
        'Try an example',
        `<p>Check a real address or start with a hypothetical plan.</p>${line('inspectLink:EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', 'Coins', 'Inspect the USDC mint', 'Check supply, permissions and the CoinGecko price.')}${line('inspectLink:' + addrs.wallet, 'Wallet', 'Explore a public wallet', 'See SOL, tokens and recent activity.')}${line('inspectLink:' + addrs.program, 'ShieldCheck', 'Inspect a program', 'Find the upgrade authority and deployed code.')}${line('sample', 'Coins', 'Editable example', '1,000 JUP with a $200 target in nine days.')}${line('public', 'Wallet', 'Read a public escrow', 'Check the example wallet’s current status.')}${line('archive', 'History', 'Recorded custody example', stamp(archival.at))}<div class="lookupResult"></div>`,
      ]
    case 'search':
      return [
        'Find a position',
        `<label class="field">Product or public Solana address<span class="input">${I('Search')}<input id="query" spellcheck="false" autocapitalize="off" placeholder="Name, wallet, mint or program" autocomplete="off" maxlength="100"></span></label><div id="matches"></div><small>Checks use public Solana data. Never paste a private key.</small>${btn('samples', 'Choose an example', 'Layers')}`,
      ]
    case 'position':
      return [
        'Explore an amount',
        `<p>Enter an illustrative JUP amount. No connection or deposit is needed.</p>${field('editQty', 'JUP amount', plan.qty || '', 'JUP')}<div id="equiv"></div>${primary('applyQty', 'Update position')}${btn('search', 'Look up a public address', 'Wallet')}`,
      ]
    case 'withdraw':
      return [
        'How to withdraw',
        `<div class="answer inline"><small>${real() ? 'Public position' : 'Estimated claim for a new request'}</small><div class="metric">${real() ? units(position.held) + ' JUP' : dt(waitEnd(), true)}</div><p>${real() ? status(position) : waitText() + ' from request'}</p></div>
 <ol><li>Open Jupiter’s voting site and connect the wallet holding the stake.</li><li>Choose <b>Unstake</b>, enter the amount and confirm on Jupiter. Check existing requests first.</li><li>After your cooldown, return to Jupiter and claim your JUP.</li></ol>
 ${note('Check the reward deadline first. Jupiter says you cannot claim rewards during the waiting period.', 'warn', 'Clock3')}${evidence(urls.jup, 'Official Jupiter staking page')}${goPlan()}`,
      ]
    case 'rewards':
      return [
        'Staking rewards',
        `<p>Jupiter distributes quarterly JUP rewards from a shared pool. Your share depends on your time-weighted stake and other eligible participants. Claiming pauses during the cooldown.</p>
 <h3>Illustrative quarterly return</h3>${field('rewardQty', 'JUP held for a full quarter', q || '', 'JUP')}${field('rate', 'Your assumed rate for that quarter', '', '%')}<div id="earned" aria-live="polite">Enter an amount and rate. Jupiter does not promise a fixed return.</div>${evidence(urls.jup, 'Jupiter rewards FAQ')}${evidence(urls.cg, isLive() ? 'CoinGecko price' : 'Reference price', stamp(priceAt))}`,
      ]
    case 'identity':
      return [
        'JUP identity check',
        `${identityStatus()}<code>${addrs.mint}</code>${btn('copy:mint', 'Copy mint address', 'Copy')}${mini('Scope', 'The match identifies a supported mint. It cannot certify a website or transaction.')}${evidence(urls.cg, 'jupiter-exchange-solana', brief?.token?.ok ? stamp(brief.token.checked) : 'Unchecked')}${evidence(addr('locker'), 'Solana locker', currentChain() ? stamp(chain.at) : 'Unchecked')}`,
      ]
    case 'upgrade':
      return [
        'Who can change the rules?',
        `${note('Program status: ' + upgradeText())}
 ${currentChain() ? `<p>Deployment slot ${chain.deploySlot}. The upgrade authority can replace program code. An address alone does not establish who holds the keys.</p>${chain.upgradeAuthority ? ext(explorer(chain.upgradeAuthority), 'View upgrade authority') : ''}` : ''}
 ${mini('Separate permissions', 'The staking configuration can change independently of a code deployment. The 2025 transaction is a recorded example.')}<div>${addressLine('data')}${addressLine('governor')}</div>${btn('replay', 'Replay the rule change', 'History')}${evidence(addr('program'), 'Staking program', currentChain() ? stamp(chain.at) : 'Unchecked')}`,
      ]
    case 'mint':
    case 'freeze':
      return permissions(name)
    case 'delegate':
      return [
        'Who can move the tokens?',
        `<p>The Jupiter escrow controls its token account. Standard withdrawal requires the escrow owner’s signature. Staking code may be upgradeable.</p>${note('This check does not inspect wallet-wide spending approvals. A voting delegate alone has no spending permission.')}${btn('custody', 'Inspect custody', 'Vault')}${evidence(addr('program'), 'Staking program')}`,
      ]
    case 'fee':
      return [
        'Transfer fees',
        `<p>The original SPL Token Program does not include a Token-2022 transfer fee extension. Network costs and other protocol or trading fees are separate.</p>${evidence(addr('mint'), 'JUP token mint', currentChain() ? stamp(chain.at) : 'Unchecked')}`,
      ]
    case 'custody':
    case 'archive': {
      const p = name === 'archive' || !real() ? archival : position
      return [
        'Where are the tokens?',
        `<p>${p === archival ? 'Recorded public example.' : 'Selected public position.'} ${stamp(p.at)}.</p>${steps(p)}
 ${note('The mint, amount and authority matched at slot ' + p.slot + '.', 'pos', 'CircleCheck')}<p>${status(p)}</p>${p === archival ? evidence(urls.sample, 'Original withdrawal request') + primary('public', 'Check this wallet now') : btn('recheck', 'Recheck wallet', 'RefreshCw')}<div class="lookupResult"></div>`,
      ]
    }
    case 'history':
      return [
        'Contract time machine',
        `<p>Selected events. Open a record to review the evidence.</p>${timeline().replace(/<div class="section">.*?<\/div>/, '')}${eventRow('upgrade', 'May 3, 2024', 'Recorded code deployment', 'Slot 263565687 in the Dec 14, 2026 capture.')}${btn('sources', 'Browse sources', 'FileText')}`,
      ]
    case 'replay':
      return [
        'Withdrawal period shortened',
        `${note('Historical replay from Nov 24, 2025 at 23:51 UTC. This event is archived.', '', 'History')}${timeBars()}
 ${mini('Who did it affect?', 'Existing stakers starting a new standard unstake could claim 23 days sooner. Jupiter cited feedback from holders. Check the actual escrow for requests pending at the time.')}
 ${note('For an illustrative request on ' + dt(Date.now(), true) + ', the old window ends ' + dt(Date.now() + 30 * day, true) + '. The seven-day window ends ' + dt(Date.now() + 7 * day, true) + '.')}
 <div>${evidence(urls.faq, 'Earlier DAO FAQ', 'Jun 25, 2025')}${evidence(urls.tx, 'Solana parameter change', 'Nov 24, 2025')}${evidence(urls.post, 'Jupiter announcement', 'Nov 25, 2025')}</div>${primary('withdraw', 'See withdrawal steps')}`,
      ]
    case 'checks':
      return [
        'Solana checks',
        `${diffView(chain?.prior)}<p>Compares waiting periods, voting parameters, authorities and program deployment slots. Missing data cannot confirm unchanged terms.</p><div>${pair('Last finalized slot', currentChain() ? chain.slot : 'Unavailable')}${pair('Previous slot', chain?.prior?.slot || 'No prior read')}</div>${evidence(addr('locker'), 'Staking configuration', currentChain() ? stamp(chain.at) : 'Unchecked')}${btn('snapshot', 'View recorded no-change example', 'History')}`,
      ]
    case 'snapshot':
      return [
        'Recorded no-change check',
        `${note('Historical evidence only. Two finalized reads returned the same four locker parameters.')}<div>${pair('Dec 14, 2026 at 06:14:54 UTC', 'Slot 481305829')}${pair('Dec 14, 2026 at 06:16:00 UTC', 'Slot 481306133')}</div><p>Both had a standard wait of 604,800 seconds. The archived responses are included with the source.</p>${evidence(addr('locker'), 'Locker account')}`,
      ]
    case 'method':
      return [
        'How scenarios work',
        `<p>Each move compares two CoinGecko UTC daily prices separated by the waiting period, rounded up to whole days. The latest price is multiplied by the selected quantity and each past percentage move.</p><p>For a pending withdrawal, only the remaining wait is used. For staying staked, the standard period provides a common comparison.</p>${note('These overlapping periods are historical examples. They cannot predict a sale price.')}${evidence(urls.cg, 'CoinGecko JUP', stamp(priceAt))}`,
      ]
    case 'market':
      return marketPanel()
    case 'products':
      return compareProducts()
    case 'sources':
      return [
        'Sources and timestamps',
        `<p>Terms and instructions were reviewed on Dec 14, 2026. All times are UTC.</p><div>${evidence(urls.cg, 'JUP quote' + (isLive() ? '' : ' (reference)'), stamp(priceAt))}${evidence(urls.cg, 'Market history', historyOK() && isLive() ? stamp(brief.days.checked) : 'Dec 14, 2026 reference')}${evidence(urls.jup, 'Jupiter terms')}${evidence(addr('locker'), 'Solana configuration', currentChain() ? stamp(chain.at) : 'Unavailable')}${evidence(addr('mint'), 'JUP mint', currentChain() ? stamp(chain.at) : 'Unavailable')}${evidence(urls.tx, 'Withdrawal change', 'Nov 24, 2025')}${evidence(msolDocs, 'Marinade Liquid terms')}</div><p>CoinGecko ID: jupiter-exchange-solana. Prices change independently of contract terms. The historical replay uses the decoded finalized transaction at slot 382304357.</p>${btn('refresh', 'Refresh sources', 'RefreshCw')}`,
      ]
    case 'coverage':
    case 'help':
      return [
        'About Stake Brief',
        `<p>Top DAOs shows eight governance communities and their token prices. Compare staking covers four options with withdrawal rules, contract details, historical replays, a planner and a local watch. Wallet scans check staked JUP, mSOL, JitoSOL and native SOL stake accounts.</p>${note('Read-only. Never enter a secret. Wallet checks send public addresses to the configured Solana RPC. Saving a watch stores the plan and any public address in this browser. Background checks require opt-in in My watch.')}${btn('samples', 'Choose an example', 'Layers')}${btn('sources', 'Review sources', 'FileText')}`,
      ]
    case 'save':
      return [
        saved ? 'Update your watch' : 'Save a watch',
        `<p>${saved ? 'Replace the saved watch with this plan?' : 'Review terms and market moves when you return.'}</p><div>${pair(real() ? 'Public position' : 'Hypothetical position', units(q) + ' JUP')}${pair(isLive() ? 'Market value' : 'Reference value', money(q * price))}${pair('Withdrawal period', waitText())}${pair('Target', money(plan.goal) + ' by ' + dt(plan.due, true))}</div>${note('Stored on this browser only. ' + (real() ? 'The public address will be rechecked through Solana RPC. ' : '') + 'Background alerts are optional on the local server.')}${primary('confirmSave', saved ? 'Replace watch' : 'Save to my watch')}${btn('close', 'Cancel')}`,
      ]
    case 'remove':
      return [
        'Remove saved watch?',
        `<p>Only the local plan is removed. Your stake stays untouched.</p>${primary('delete', 'Remove watch')}${btn('close', 'Cancel')}`,
      ]
    case 'receipt':
      return [
        'Saved staking receipt',
        `<p>${stamp(saved.at)}</p><div>${pair('JUP', units(saved.plan.qty))}${pair('Value', money(saved.plan.qty * saved.usd))}${pair(saved.reference ? 'Reference price timestamp' : 'Price timestamp', stamp(saved.priceAt))}${pair('Recorded wait', saved.chain ? span(saved.chain.seconds) : 'Unverified')}${pair('Rewards', 'Quarterly, time-weighted')}${addressLine('mint')}${addressLine('locker')}</div>${btn('sources', 'View sources', 'FileText')}`,
      ]
  }
}
function show(name, back = false) {
  if (name === 'market' && !back) {
    marketNote = note('Checking GeckoTerminal. Showing the dated reference below.')
    poolIndex = 0
    fetchMarket()
  }
  const data = popup(name)
  if (!data) return
  if (!dialog.open) {
    anchor = document.activeElement
    trail = []
  } else if (!back && modeModal !== name) trail.push(modeModal)
  modeModal = name
  dialog.innerHTML = `<div class="modalbar">${trail.length ? '<button aria-label="Back" data-act="back">' + I('ArrowLeft', 19) + '</button>' : ''}<h2 id="modalTitle">${data[0]}</h2><button aria-label="Close" data-act="close">${I('X', 20)}</button></div><div class="stack modalbody">${data[1]}<div id="msg" role="status"></div></div>`
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  if (name === 'wallet' && walletBusy) {
    dialog.querySelector('button').focus({ preventScroll: true })
  } else if (name === 'search') {
    $('#matches').innerHTML = searchResult(
      '',
      tab === 'planner' ? 'planner' : tab === 'contract' ? 'contract' : 'overview',
    )
    $('#query').focus()
  } else if (name === 'position') {
    editPosition()
    $('#editQty').select()
  } else dialog.querySelector('button').focus({ preventScroll: true })
}
function closePopup() {
  if (!dialog.open) return
  if (modeModal === 'stakeReplay' && location.hash === routeId(tab) + '/replay')
    history.replaceState(null, '', routeId(tab))
  if (modeModal === 'wallet') {
    walletBusy = false
    session.cancel()
    if (!session.address) scanResult = null
    walletHeader()
  }
  requestId++
  dialog.close()
  dialog.innerHTML = ''
  modeModal = ''
  if (mActive) paintAsset(false)
  if (!mActive && refreshOnClose && !$('#addressQuery') && !$('#customQty') && !$('#qty')) render(false)
  refreshOnClose = false
  anchor?.focus?.({ preventScroll: true })
}
function editPosition() {
  const q = +$('#editQty').value
  $('#equiv').textContent = validQty(q)
    ? money(q * price) + ' at ' + money(price, 6) + ' per JUP, CoinGecko'
    : 'Enter a positive JUP amount.'
  $('[data-act="applyQty"]').disabled = !validQty(q)
}
async function fetchMarket() {
  const id = ++counter
  const market = await fetchJSON('market').catch(() => null)
  if (id !== counter) return
  if (market?.distribution?.ok) holderData = market.distribution.data
  if (market?.venues?.ok) {
    poolData = market.venues.data
    poolAt = market.venues.checked
  }
  marketNote =
    market?.distribution?.ok && market?.venues?.ok
      ? ''
      : note('Some sources did not refresh. Check the dates shown below.', 'warn')
  if (modeModal === 'market') show('market', true)
}
function calendar() {
  const at = whenActive() ? position.end : waitEnd()
  const iso = (t) => new Date(t).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  download(
    'Stake-Brief.ics',
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Stake Brief//EN',
      'BEGIN:VEVENT',
      'UID:' + Date.now() + '@stakebrief.local',
      'DTSTAMP:' + iso(Date.now()),
      'DTSTART:' + iso(at),
      'DTEND:' + iso(at + 900000),
      'SUMMARY:Check JUP withdrawal eligibility',
      'DESCRIPTION:Check the actual claim time on Jupiter. No automatic withdrawal.',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n'),
    'text/calendar',
  )
}
function beginExample() {
  picked = true
  position = null
  planDraft = null
  plan = sample()
  go(tab === 'planner' ? 'planner' : 'overview')
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]')
  if (!b) {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closePopup()
    }
    return
  }
  const [a, k] = b.dataset.act.split(':')
  if (['alertRefresh', 'alertInbox', 'alertOff', 'alertPush', 'alertTest'].includes(a)) {
    await alerts.run(a)
    return
  }
  if (Object.hasOwn(navs, a)) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    if (tab === 'watch' && ['overview', 'contract', 'planner'].includes(a) && !dialog.open) {
      const w = watchBook[mActive]
      if (mActive && w && !w.account) {
        draft = { qty: w.qty, due: w.due, goal: w.goal, scenario: w.scenario, hold: w.hold }
        screenProduct = mActive
      }
      if (!mActive && saved && !saved.address) {
        plan = { ...saved.plan }
        picked = true
        planDraft = null
        position = null
      }
    }
    go(a)
    return
  }
  switch (a) {
    case 'nativeShare':
      try {
        await navigator.share({ title: 'Stake Brief', text: $('#reportText').value })
      } catch (err) {
        if (err.name !== 'AbortError' && $('#msg'))
          $('#msg').textContent = 'Sharing unavailable. Copy or save this report.'
      }
      break
    case 'copyReport':
      await copy($('#reportText').value)
      break
    case 'downloadReport':
      exportReport()
      break
    case 'skipConversion':
      draft = {}
      paintAsset(true)
      break
    case 'comparePlan': {
      const scenario = board.scenario()
      if (!Number.isFinite(scenario.sol) || scenario.sol <= 0 || scenario.sol > 1e9) {
        notify('Enter a valid SOL amount first.')
        $('#exploreAmount').focus()
        break
      }
      openAsset(k, 'overview', null, scenario)
      break
    }
    case 'rank':
      $('#daoSort').value = k
      board.input($('#daoSort'))
      $('[data-act="rank:' + k + '"]')?.focus({ preventScroll: true })
      break
    case 'browse':
      board.changeView(k)
      break
    case 'dao':
      board.refresh(false, 'daos')
      show('dao:' + k)
      break
    case 'retryBoard':
      board.refresh(true)
      break
    case 'past': {
      openAsset(k, 'contract')
      if (k === 'msol') {
        if (!activeData(k).change) {
          const response = await fetchJSON('staking/msol').catch(() => null)
          if (response) dataByProduct[k] = response
        }
        if (mActive !== k || tab !== 'contract' || dialog.open) return
        show('feeReplay')
      } else show('stakeReplay')
      break
    }
    case 'pressure':
      setPressure(k)
      break
    case 'wallet':
      openWallet()
      break
    case 'pasteWallet':
      openWallet()
      $('#walletInput')?.focus()
      break
    case 'connect':
      await connectWallet(+k)
      break
    case 'copyRead':
      if (publicKey(k)) await copy(k)
      break
    case 'inspectLink':
      if (!publicKey(k)) break
      go('home')
      $('#homeQuery').value = k
      lookup(true)
      break
    case 'inspectRefresh': {
      const field = dialog.open ? $('#query') : $('#addressQuery') || $('#homeQuery')
      if (field?.value.trim() === k) await readAddress(field)
      break
    }
    case 'scanRead': {
      const q = k
      if (session.address && q !== session.address) {
        notify('Disconnect before scanning another wallet.')
        break
      }
      await scanWallet(q)
      break
    }
    case 'scanInput':
      await scanWallet($('#walletInput').value.trim())
      break
    case 'scanAgain':
      await scanWallet(session.address || scanResult.address)
      break
    case 'scanSample':
      await scanWallet(addrs.wallet)
      break
    case 'anotherWallet':
      scanResult = null
      openWallet()
      break
    case 'disconnect':
      await session.disconnect()
      break
    case 'chooseManual':
      clearProduct()
      break
    case 'useStake': {
      const p = scanResult.position
      if (Date.now() - p.at > 180000) {
        await scanWallet(scanResult.address)
        break
      }
      position = p
      planDraft = null
      picked = true
      plan = { ...clean(), type: 'wallet', qty: p.held }
      go(tab === 'planner' ? 'planner' : 'overview')
      break
    }
    case 'useToken': {
      const t = scanResult.tokens
      if (Date.now() - t.at > 180000) {
        await scanWallet(scanResult.address)
        break
      }
      openAsset(k, 'planner', { ...t[k], slot: t.slot, at: t.at, owner: scanResult.address })
      break
    }
    case 'useNative': {
      const account = scanResult.native.accounts[+k]
      if (Date.now() - account.at > 180000) {
        await scanWallet(scanResult.address)
        break
      }
      openAsset('sol', tab === 'contract' ? 'contract' : 'planner', account)
      break
    }
    case 'assetPlan':
    case 'assetContract':
    case 'assetOverview': {
      const page = { assetPlan: 'planner', assetOverview: 'overview', assetContract: 'contract' }[a]
      if (k && k !== mActive) openAsset(k, page)
      else go(page)
      break
    }
    case 'assetWatch':
      remember()
      closePopup()
      picked = false
      position = null
      plan = clean()
      mActive = k === 'jup' ? false : k
      go('watch')
      break
    case 'confirmAsset':
      saveAsset()
      break
    case 'reviewAsset': {
      const w = watchBook[mActive],
        h = heldNow[mActive]
      if (
        w.account &&
        (!h || h.frozen || Date.now() - h.at > 180000 || h.amount < w.qty || h.owner !== w.owner)
      ) {
        notify('Refresh or rescan the saved position first.')
        break
      }
      draft = { qty: w.qty, due: w.due, goal: w.goal, holding: h, scenario: w.scenario, hold: w.hold }
      go('planner')
      break
    }
    case 'deleteAsset': {
      const next = { ...watchBook }
      delete next[mActive]
      try {
        localStorage.setItem(stakeWatchKey, JSON.stringify(next))
      } catch {
        notify('Cannot remove this watch.')
        break
      }
      closePopup()
      delete heldNow[mActive]
      delete watchBook[mActive]
      alerts.sync()
      mActive = false
      draft = {}
      go('watch')
      break
    }
    case 'liquidRefresh':
      notify('Checking the latest readings…')
      await loadAsset(mActive)
      break
    case 'refresh':
      closePopup()
      await load(true)
      break
    case 'back':
      show(trail.pop(), true)
      break
    case 'close':
      closePopup()
      break
    case 'fillMint':
      $('#addressQuery').value = addrs.mint
      checkMint()
      break
    case 'product':
      selectProduct(k)
      break
    case 'sample':
      beginExample()
      break
    case 'public':
    case 'recheck':
    case 'lookupWallet':
      await lookupPosition(
        a === 'public'
          ? addrs.wallet
          : a === 'recheck'
            ? position.owner
            : ($('#query') || $('#homeQuery')).value.trim(),
        b,
      )
      break
    case 'clearQuery':
      $('#homeQuery').value = ''
      lookup()
      $('#homeQuery').focus()
      break
    case 'range':
      range = +k
      $('.price').innerHTML = chart()
      chartEvents()
      $('.tabs .on').focus({ preventScroll: true })
      break
    case 'setCustom':
      checkCustom()
      if (b.disabled) return
      plan = {
        ...clean(),
        type: real() ? 'wallet' : 'custom',
        qty: +$('#customQty').value,
        goal: +$('#customGoal').value,
        due: $('#customDate').value,
        part: +(+$('#customQty').value / 2).toFixed(6),
      }
      picked = true
      planDraft = null
      go('planner')
      break
    case 'applyQty':
      plan = { ...clean(), qty: +$('#editQty').value }
      picked = true
      position = null
      planDraft = null
      closePopup()
      render(false)
      break
    case 'reset':
      delete scenarios.jup
      planDraft = null
      position = null
      plan = clean()
      render()
      break
    case 'mode':
      if (['#qty', '#goal', '#due'].some((id) => validate($(id)))) {
        notify('Check your amount, target and date.')
        return
      }
      plan.qty = +$('#qty').value
      plan.goal = +$('#goal').value
      plan.due = $('#due').value
      plan.mode = k
      if (!plan.part || plan.part >= plan.qty) plan.part = +(plan.qty / 2).toFixed(6)
      render(false)
      break
    case 'calendar':
      calendar()
      break
    case 'copy':
      b.disabled = true
      try {
        await copy(addrs[k])
      } finally {
        b.disabled = false
      }
      break
    case 'save':
      if (!validPlan(plan)) {
        go('planner')
        notify('Set a goal and date to save this watch.')
      } else show('save')
      break
    case 'confirmSave':
      savePlan()
      break
    case 'baseline':
      if (currentChain() && saved) {
        saved.chain = { ...chain, prior: null }
        try {
          localStorage.setItem(watchKey, JSON.stringify(saved))
        } catch {
          canStore = false
        }
        render(false)
      }
      break
    case 'openPlan':
      picked = true
      planDraft = null
      position = null
      plan = { ...saved.plan }
      if (saved.address) {
        if (!watchRead?.owner || Date.now() - watchRead.at > 180000) await readWatch()
        if (!saved || !watchRead?.owner) {
          notify('The saved address could not be verified. Refresh checks to try again.')
          plan = clean()
          return
        }
        position = watchRead
        if (position.held !== plan.qty || (whenActive() && plan.mode !== 'full')) {
          plan = { ...clean(), type: 'wallet', qty: position.held }
          go('overview')
          notify('This position has changed. Review the latest details first.')
          return
        }
      }
      go('planner')
      break
    case 'delete':
      try {
        localStorage.removeItem(watchKey)
      } catch {
        notify('Storage unavailable. Check browser settings.')
        return
      }
      saved = null
      alerts.sync()
      watchRead = null
      monitorMode = 'check'
      closePopup()
      go('watch')
      break
    case 'monitor':
      monitorMode = k
      render(false)
      bFocus(k)
      break
    default:
      show(a)
  }
})
function bFocus(k) {
  $('[data-act="monitor:' + k + '"]').focus({ preventScroll: true })
}
document.addEventListener('input', (e) => {
  const el = e.target
  if (el.id === 'reportText') return
  if (el.id === 'claimHour') adjustClaim(el)
  if (['exploreAmount', 'compareGoal', 'compareDue'].includes(el.id)) board.input(el)
  if (el.id === 'homeQuery') lookup()
  if (el.id === 'addressQuery') {
    $('#addressResult').innerHTML = ''
    if (/^0x[0-9a-f]{40}$/i.test(el.value.trim()) || (isKey(el.value.trim()) && !publicKey(el.value.trim())))
      checkMint()
  }
  if (el.id === 'query')
    $('#matches').innerHTML = searchResult(
      el.value,
      tab === 'contract' ? 'contract' : tab === 'planner' ? 'planner' : 'overview',
    )
  if (['homeQuery', 'query', 'addressQuery'].includes(el.id) && publicKey(el.value.trim())) {
    // Do not send a partially typed key while a visitor is still entering it.
    const value = el.value
    const run = () => {
      if (!el.isConnected || el.value !== value) return
      if (el.id === 'addressQuery') {
        if (!$('#addressResult .readSlot')) checkMint()
      } else if (!hostRead(el)?.childElementCount) readAddress(el)
    }
    if (e.inputType === 'insertText' && e.data?.length === 1) setTimeout(run, 500)
    else run()
  }
  if (el.id === 'walletInput' && e.inputType === 'insertFromPaste' && publicKey(el.value.trim()))
    scanWallet(el.value.trim())
  if (el.id === 'editQty') editPosition()
  if (el.closest('.plan')) calculate()
  if (el.id.startsWith('custom')) checkCustom()
  if (el.id === 'liquidQty') {
    delete draft.scenario
    delete draft.fromCompare
  }
  if (el.id.startsWith('liquid')) updateStakeEstimate()
  if (el.hasAttribute('aria-invalid')) markInvalid(el)
  if (['rewardQty', 'rate'].includes(el.id)) {
    const amount = +$('#rewardQty').value,
      r = +$('#rate').value,
      n = (amount * r) / 100
    $('#earned').innerHTML =
      validQty(amount) && $('#rate').value && r >= 0 && r <= 100
        ? note(
            units(+n.toFixed(6)) +
              ' JUP, worth ' +
              money(n * price) +
              ' at the displayed price. Actual rewards vary.',
          )
        : 'Enter a positive amount and a rate between 0 and 100%.'
  }
})
document.addEventListener('change', (e) => {
  if (e.target.id === 'liquidWait') {
    const period = +e.target.value
    draft.hold = period ? { period, until: Date.now() + period * day } : null
    updateStakeEstimate()
  }
  if (e.target.id === 'personalReport')
    $('#reportText').value = reportText(mActive || 'jup', e.target.checked)
  // Text and date inputs already updated on input. Replacing a button on blur cancels its click.
  if (e.target.matches('#products select')) board.input(e.target)
  if (e.target.id === 'pool') {
    $('#poolSummary').innerHTML = poolMetrics(poolData[+e.target.value])
  }
})
document.addEventListener('focusout', (e) => {
  const el = e.target
  if (
    el.isConnected &&
    el.closest('.field') &&
    el.matches('input[type=number],input[type=date]') &&
    el.id !== 'rate' &&
    el.id !== 'exploreAmount' &&
    !el.id.startsWith('liquid')
  )
    markInvalid(el)
})
dialog.addEventListener('cancel', (e) => {
  e.preventDefault()
  closePopup()
})
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    if ($('#homeQuery') && !dialog.open) $('#homeQuery').focus()
    else show('search')
  }
  if (
    !dialog.open &&
    e.key === 'Escape' &&
    $('#results') &&
    (!$('#results').hidden || !$('#homeRead').hidden)
  ) {
    e.preventDefault()
    $('#homeQuery').value = ''
    lookup()
    $('#homeQuery').focus()
  }
  if (e.key === 'ArrowDown' && (e.target.id === 'homeQuery' || e.target.id === 'query')) {
    const list = $(e.target.id === 'homeQuery' ? '#results' : '#matches')
    if (!list.hidden && list.querySelector('button')) {
      e.preventDefault()
      list.querySelector('button').focus()
    }
  }
  if (e.target.closest?.('#results,#matches') && ['ArrowDown', 'ArrowUp'].includes(e.key)) {
    const parent = e.target.closest('#results,#matches')
    const list = [...parent.querySelectorAll('button:not(:disabled)')]
    const i = list.indexOf(e.target) + (e.key === 'ArrowDown' ? 1 : -1)
    e.preventDefault()
    if (i < 0) $(parent.id === 'results' ? '#homeQuery' : '#query').focus()
    else list[Math.min(i, list.length - 1)]?.focus()
  }
  if (e.key === 'Enter' && e.target.id === 'editQty') $('[data-act="applyQty"]').click()
  if (e.key === 'Enter' && e.target.id === 'walletInput') $('[data-act=scanInput]').click()
  if (e.key === 'Enter' && e.target.id === 'query') {
    if (publicKey(e.target.value.trim())) readAddress(e.target)
    else $('#matches button')?.focus()
  }
})
for (const event of ['register', 'unregister'])
  registry.on(event, () => {
    if (modeModal === 'wallet' && !walletBusy && !session.address && !scanResult && !$('#walletInput')?.value)
      openWallet()
  })
const board = createExplorer({
  $,
  I,
  btn,
  ext,
  field,
  mini,
  pair,
  stamp,
  esc,
  money,
  units,
  line,
  assetIcon,
  terms: productList,
  fetchJSON,
})
const alerts = alertsUI({
  $,
  btn,
  fetchJSON,
  stamp,
  esc,
  productNames,
  watches: () => [
    ...(saved ? [{ id: 'jup', due: saved.plan.due, saved: saved.at, end: saved.end }] : []),
    ...Object.entries(watchBook).map(([id, w]) => ({
      id,
      due: w.due,
      saved: w.at,
      account: id === 'sol' ? w.account : undefined,
    })),
  ],
})
setupMotion()
readRoute()
render()
alerts.sync()
openReplayRoute()
load()
setInterval(() => {
  if (!document.hidden) load()
}, 120000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) load()
})
