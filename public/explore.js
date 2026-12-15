import { daos, pools, findDaos, rank, reward, afterFee } from './daos.js'
import { DAY, dateKey, validUSD } from './model.js'
import { assessment, calendarDate, breakEven } from './insights.js'
import { stakeProducts } from './product.js'

const usd = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
})
const compact = (n) => (Number.isFinite(n) ? usd.format(n) : 'N/A')
const pct = (n) => (Number.isFinite(n) ? n.toFixed(2) + '%' : 'N/A')
const change = (n) =>
  Number.isFinite(n)
    ? `<span class="${n > 0 ? 'gain' : n < 0 ? 'loss' : ''}">${n > 0 ? '+' : ''}${pct(n)}</span>`
    : 'N/A'
const logo = (d, s = 38) =>
  `<img src="assets/${d.symbol.toLowerCase()}.webp" width="${s}" height="${s}" alt="">`
const sorts = {
  cap: 'Market cap',
  volume: '24h volume',
  week: '7d price change',
  month: '30d price change',
  name: 'Name A to Z',
}
const sectors = ['All sectors', ...new Set(daos.map((d) => d.sector))]
const options = (values, value) =>
  Object.entries(values)
    .map(
      ([key, label]) => `<option value="${key}" ${String(value) === key ? 'selected' : ''}>${label}</option>`,
    )
    .join('')
function spark(points, trend, key) {
  if (!points?.length) return ''
  const min = Math.min(...points),
    range = Math.max(...points) - min || 1
  const path = points
    .map(
      (v, i) =>
        ((i * 112) / (points.length - 1)).toFixed(1) + ',' + (32 - (30 * (v - min)) / range).toFixed(1),
    )
    .join(' ')
  const y = 32 - (30 * (points.at(-1) - min)) / range
  return `<svg class="spark ${trend > 0 ? 'gain' : trend < 0 ? 'loss' : ''}" viewBox="-1 -2 118 40" aria-hidden="true">
  <defs><linearGradient id="fill-${key}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".16"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
  <polygon points="0,38 ${path} 112,38" fill="url(#fill-${key})"/>
  <polyline points="${path}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
  <circle cx="112" cy="${y}" r="2.25" fill="currentColor"/></svg>`
}

export function explorer({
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
  terms,
  fetchJSON,
}) {
  let view = 'daos',
    sort = 'cap',
    sector = sectors[0],
    amount = '10',
    period = 30,
    goal = '',
    due = '',
    basis = 'mean'
  const results = {},
    pending = {},
    fetched = {}
  const quote = (d) => results.daos?.data?.[d.symbol]
  const rate = (id) => results.staking?.[id]?.data
  const price = (q) => (q ? money(q.price, q.price < 0.01 ? 6 : 4) : 'N/A')
  const source = (d) =>
    'https://www.coingecko.com/en/coins/' + ({ JUP: 'jupiter', JTO: 'jito' }[d.symbol] || d.id)
  const byName = (a, b) => a.name.localeCompare(b.name)
  const switcher = (id, label, count) =>
    `<button data-act="browse:${id}" aria-pressed="${view === id}">${I(id === 'daos' ? 'Landmark' : 'ChartNoAxesColumn', 17)}${label} <small>${count}</small></button>`
  function content() {
    return `<div class="boardHead"><div class="boardTabs" role="group" aria-label="Explore Solana">${switcher('daos', 'Top DAOs', daos.length)}${switcher('staking', 'Compare staking', 4)}</div>
    ${
      view === 'daos'
        ? `<div class="boardControls">
    <label>${I('ListFilter', 16)}<select id="sectorFilter" aria-label="Filter by sector">${options(Object.fromEntries(sectors.map((s) => [s, s])), sector)}</select>${I('ChevronDown', 15)}</label>
    <label>${I('ArrowDownWideNarrow', 16)}<select id="daoSort" aria-label="Sort DAOs by">${options(sorts, sort)}</select>${I('ChevronDown', 15)}</label></div>`
        : btn('products', 'Compare withdrawal rules', 'GitCompareArrows', 'link')
    }</div>
    ${
      view === 'daos'
        ? `<p class="boardLead marketNote">Prices exclude staking rewards. ${btn('ranking', 'How rankings work', 'Info', 'link')}</p>`
        : `<p class="boardLead">Compare two liquid staking options. Choose a holding period and add an optional target to check what you could claim.</p>
    <div class="rewardFilters simFilters">${field('exploreAmount', 'Starting amount', esc(amount), 'SOL', 'number', 'min="0" max="1000000000"')}
    <label>Holding period<select id="exploreDays">${options({ 30: '30 days', 90: '90 days', 365: '1 year' }, period)}</select></label>
    ${field('compareGoal', 'Target value', esc(goal), 'USD', 'number', 'placeholder="Optional"').replace(' required', '')}
    ${field('compareDue', 'Needed by', esc(due), '', 'date', 'min="' + dateKey(Date.now()) + '" max="2099-12-31"').replace(' required', '')}
    <label>Rank by<select id="yieldSort">${options({ mean: '30-day avg. APY', apy: 'Latest APY', net: 'Gain after fee · 30d avg.' }, basis)}</select></label></div>`
    }
    <div id="boardResults" aria-live="polite">${rows()}</div>
    ${view === 'staking' ? `<div id="stakingTerms">${terms()}</div>` : ''}`
  }
  function rows() {
    return view === 'daos' ? directory() : yields()
  }
  function directory() {
    const list = daos.filter((d) => sector === sectors[0] || d.sector === sector).sort(byName)
    const ordered = sort === 'name' ? list : rank(list, (d) => quote(d)?.[sort])
    const times = list.map((d) => quote(d)?.at).filter(Boolean)
    const loading = !results.daos
    const status = loading
      ? 'Checking CoinGecko…'
      : times.length
        ? 'CoinGecko · Oldest quote shown ' + stamp(Math.min(...times))
        : 'CoinGecko prices unavailable. Showing names only.'
    const label = sort === 'name' ? 'Alphabetical' : sorts[sort] + ', highest first'
    const heading = (key, title) =>
      `<span><button data-act="rank:${key}" aria-label="Sort by ${title}" aria-pressed="${sort === key}">${title}${sort === key ? I(key === 'name' ? 'ArrowUp' : 'ArrowDown', 13) : ''}</button></span>`
    return `<div class="daoGrid daoHeader"><span>#</span>${heading('name', 'DAO / Token')}<span>Price</span>${heading('cap', 'Market cap')}${heading('volume', '24h volume')}<span>7d trend</span>${heading('week', '7d price')}${heading('month', '30d price')}<span></span></div>
    ${ordered
      .map((d, i) => {
        const q = quote(d)
        const numbered = sort === 'name' || Number.isFinite(q?.[sort])
        return `<button class="daoGrid daoRow" data-act="dao:${d.symbol}">
      <span class="ordinal">${numbered ? i + 1 : ''}</span><span class="daoIdentity">${logo(d)}<span><strong>${d.name}</strong><small>${d.symbol} · ${d.focus}</small></span></span>
      <span>${price(q)}</span><span>${compact(q?.cap)}</span><span>${compact(q?.volume)}</span><span>${spark(q?.points, q?.week, d.symbol)}</span><span>${change(q?.week)}</span><span>${change(q?.month)}</span>${I('ChevronRight', 16)}</button>`
      })
      .join('')}
    <div class="boardFoot"><span>${list.length} of ${daos.length} · ${label}</span><span>${status} ${!loading && times.length < list.length ? btn('retryBoard', 'Retry', 'RefreshCw', 'link') : ''}</span></div>`
  }
  function yields() {
    const valid = reward(+amount, period, 1) !== null
    const selected = basis === 'net' ? 'mean' : basis
    const now = Date.now(),
      until = now + period * DAY
    const { clock, sol } = results.staking || {}
    const priced = sol?.usd > 0 && now - sol.at < 900000 && sol.at <= now + 60000
    if (!valid || +(+amount).toFixed(9) !== +amount)
      return '<p role="alert">Enter a positive SOL amount up to 1 billion with at most nine decimals.</p>'
    if (goal && !validUSD(+goal))
      return '<p role="alert">Enter a positive dollar value with up to two decimals.</p>'
    if (due && (due < dateKey(now) || due > '2099-12-31'))
      return '<p role="alert">Choose a future deadline.</p>'
    const estimates = Object.keys(pools).map((id) => {
      const q = rate(id),
        exit = results.staking?.[id]?.exit
      const v = assessment({
        id,
        now,
        plan: { qty: +amount, goal: +goal, due, hold: { until }, scenario: { basis: selected } },
        data: {
          clock,
          pool: exit ? { ...exit, rate: 1 } : null,
          quote: priced ? { sol: sol.usd, solAt: sol.at } : null,
        },
        yieldData: q,
      })
      const { reason } = afterFee(id, +amount, reward(+amount, period, q?.[selected]), exit, now)
      return { id, q, exit, v, net: v?.net == null ? null : v.net - amount, reason }
    })
    const rows = rank(estimates, (r) => (basis === 'net' ? r.net : r.q?.[basis]))
    const ready = priced && rows.every((r) => r.v?.when)
    const fmt = (n) => units(n) + ' SOL'
    function card({ id, q, exit, v, net }) {
      const p = stakeProducts[id]
      const cushion = goal && v.value ? 100 * (1 - goal / v.value) : null
      const risk =
        cushion === null
          ? ''
          : cushion > 0
            ? 'A ' + pct(cushion) + ' SOL price drop would erase the surplus.'
            : cushion < 0
              ? 'SOL would need to rise ' + pct(-cushion) + ' to meet your target.'
              : 'Any SOL price drop would put you below target.'
      const heading = goal || due ? v.title : 'Estimated proceeds'
      const ratio = goal && v.value ? Math.min(100, (100 * v.value) / goal) : null
      return `<article class="simCard">
       <header><div class="daoIdentity">${assetIcon(id)}<span><strong>${p.name}</strong><small>${p.unit}</small></span></div><span class="simRate">${pct(q?.[selected])} APY</span></header>
       ${
         v.restriction
           ? `<p class="simWarning">${results.staking ? v.restriction : 'Checking rates and Solana…'}</p>`
           : `<div class="simNumber"><small>${heading}</small><strong>${fmt(v.net)}</strong><span>${v.value ? money(v.value) : 'USD unavailable'}</span>
       ${ratio !== null ? `<div class="simTrack"><i style="width:${ratio}%"></i></div>` : ''}</div>
       <div class="simRows">${pair('Rewards', fmt(v.gain))}${pair('Exit fee · ' + pct(exit.fee * 100), fmt(v.fee))}${pair('Gain after fee', fmt(net))}${pair('Est. claim', calendarDate(v.when))}</div>
       <p class="simRisk ${v.warning ? 'simWarning' : ''}">${v.gap} ${risk} ${v.late ? 'The wait extends beyond your deadline.' : v.timing.extra ? 'Includes one extra epoch near the cutoff.' : !risk ? 'Claim time can shift with the network.' : ''}</p>`
       }
       ${btn('comparePlan:' + id, 'Review ' + p.unit, 'ArrowRight', 'btn')}
       <small>Latest ${pct(q?.apy)} · 30-day avg. ${pct(q?.mean)}</small></article>`
    }
    return `<div class="simCaption"><span>Request after ${period} days · ${calendarDate(until)} UTC</span><span>${priced ? 'SOL ' + money(sol.usd) + ' · CoinGecko · ' + stamp(sol.at) : 'CoinGecko SOL price unavailable'}</span></div>
    <div class="simGrid">${rows.map(card).join('')}</div>
    <section class="breakEven"><div><h3>When do rewards cover the exit fee?</h3><p>${basis === 'apy' ? 'Latest' : '30-day average'} APY held constant. Includes the fee on principal and rewards. Excludes cooldown and network costs.</p></div>
    ${rows
      .map(({ id, q, exit, reason }) => {
        const days = reason ? null : breakEven(q?.[selected], exit?.fee)
        const label =
          days === null
            ? reason || 'Unavailable'
            : days === Infinity
              ? 'No break-even'
              : days === 0
                ? 'No fee'
                : days + ' days'
        return `<div class="breakItem"><small>${stakeProducts[id].unit}</small><strong>${label}</strong>
       ${Number.isFinite(days) ? `<div class="breakLine"><i style="width:${Math.min(100, (100 * period) / Math.max(1, days))}%"></i></div><small>${days > period ? days - period + ' days beyond your period' : 'Covered within ' + period + ' days'}</small>` : ''}</div>`
      })
      .join('')}</section>
    <p class="boardLead">Estimates use the ${selected === 'mean' ? '30-day average' : 'latest'} APY for ${period} days. Gain subtracts the delayed exit fee on the full balance. Rates can change. Claim dates project the current epoch length. No rewards accrue in the model during cooldown. Network costs and future SOL price changes are excluded. ${btn('yieldInfo', 'How APY works', 'Info', 'link')}</p>
    ${rows.some((r) => r.reason === 'Below minimum') ? '<p>Marinade requires at least 1.0043 SOL for a delayed exit.</p>' : ''}
    ${!ready && results.staking ? 'Check the inputs and data availability. ' + btn('retryBoard', 'Retry', 'RefreshCw', 'link') : ''}
    <small>${btn('exploreSources', 'Sources and timestamps', 'Database', 'link')} · DefiLlama and Solana</small>`
  }
  function profile(symbol) {
    const d = daos.find((x) => x.symbol === symbol)
    const q = quote(d)
    const brief =
      d.related === 'jup'
        ? btn('product:overview', 'View JUP staking terms', 'ArrowRight', 'btn primary')
        : d.related
          ? btn(
              'assetOverview:' + d.related,
              'View related ' + stakeProducts[d.related].unit + ' staking terms',
              'ArrowRight',
              'btn primary',
            )
          : '<small>This profile covers governance only. Stake Brief doesn’t scan ' +
            d.symbol +
            ' positions or calculate their exit dates.</small>'
    return [
      d.name,
      `<div class="daoIdentity">${logo(d, 44)}<span><strong>${d.symbol} · ${d.focus}</strong><small>Solana governance token</small></span></div>
      <p>${d.about}</p>${mini('Before you stake', d.check)}${brief}
      <div id="daoQuote">${profileQuote(d, q)}</div>
      <div><h3>Solana token mint</h3><code>${d.mint}</code>${ext('https://explorer.solana.com/address/' + d.mint, 'Open in Solana Explorer')}</div>
      <div class="daoSources"><h3>Governance sources</h3>${ext(d.source, 'Official governance page')}${d.more ? ext(d.more[1], d.more[0]) : ''}<small>Profile and mint reviewed Dec 15, 2026. CoinGecko links the token to this mint. Solana confirmed the account type at slot 481718030.</small></div>`,
    ]
  }
  function profileQuote(d, q) {
    return `<h3>${d.symbol} market data</h3>${q ? pair('Price', price(q)) + pair('Market cap', compact(q.cap)) + pair('24h volume', compact(q.volume)) + pair('7d price change', change(q.week)) + pair('30d price change', change(q.month)) : '<p>' + (results.daos ? 'Quote unavailable.' : 'Checking prices…') + '</p>'}
    <small>${ext(source(d), 'CoinGecko')} ${q ? stamp(q.at) : ''}</small>`
  }
  function panel(name) {
    if (name.startsWith('dao:')) return profile(name.slice(4))
    if (name === 'exploreSources')
      return [
        'Explore sources',
        mini(
          'Governance profiles',
          'Governance pages and token mints reviewed Dec 15, 2026. Open a profile for its official sources, token page and Solana record.',
        ) +
          ext('https://docs.coingecko.com/reference/coins-markets', 'CoinGecko market data') +
          (results.daos
            ? '<div>' +
              daos.map((d) => pair(d.symbol, quote(d) ? stamp(quote(d).at) : 'Unavailable')).join('') +
              '</div>'
            : '') +
          (results.staking
            ? Object.entries(pools)
                .map(([id, pool]) => {
                  const p = stakeProducts[id],
                    exit = results.staking[id]?.exit
                  return `<div class="daoSources"><h3>${p.name}</h3>${ext('https://defillama.com/yields/pool/' + pool, 'DefiLlama APY')}<small>${rate(id) ? stamp(rate(id).at) : 'Unavailable'}</small>
        ${ext('https://explorer.solana.com/address/' + p.state, 'Solana pool fee')}<small>${exit ? stamp(exit.at) + ' · Slot ' + exit.slot : 'Unavailable'}</small>${ext(p.docs, 'Withdrawal rules')}</div>`
                })
                .join('')
            : ''),
      ]
    if (name === 'ranking')
      return [
        'How rankings work',
        mini(
          'What’s included',
          'Eight selected governance communities with tokens on Solana, including multichain projects. A DAO is a community that makes shared decisions through proposals and votes.',
        ) +
          mini(
            'What “top” means',
            'The default order uses circulating token market cap in USD within this list. It tells you about token size. It can’t tell you the size of a DAO treasury, its safety or your potential profit.',
          ) +
          mini(
            'Reading the table',
            'Sort by trading volume over 24 hours or by the percentage change in token price over 7 or 30 days. Each sparkline shows seven days of prices on its own scale. Missing readings appear last without a rank.',
          ) +
          mini(
            'Looking for rewards?',
            'Compare staking estimates SOL rewards for two liquid staking options. You can also review withdrawal rules for Jupiter and native SOL.',
          ) +
          ext('https://docs.coingecko.com/reference/coins-markets', 'CoinGecko market data'),
      ]
    if (name === 'yieldInfo')
      return [
        'How APY works',
        mini(
          'Annual percentage yield',
          'APY includes compounding over a year. We use the base APY of the two liquid staking pools tracked here. Both measure rewards in SOL terms.',
        ) +
          mini(
            'What changes the order',
            'Latest APY uses the newest DefiLlama observation. The 30-day average uses one rate per UTC day for the 30 days before that observation. Gain after fee uses the 30-day average and sorts by estimated SOL remaining above your initial amount after the delayed withdrawal fee.',
          ) +
          mini(
            'Estimate',
            'Multiply the starting SOL by (1 + APY / 100) raised to the power of days / 365, then subtract the starting SOL. This illustrates a constant rate. The fee applies to the starting amount plus rewards. A negative gain means the fee exceeds the reward. This assumes you can exit at the modeled rate and earn no additional rewards during the wait.',
          ) +
          mini(
            'Other staking options',
            'Native SOL rewards vary by validator and epoch. Jupiter distributes variable JUP rewards. Neither has a single comparable SOL rate here.',
          ),
      ]
  }
  function search(q) {
    return findDaos(q)
      .map((d) =>
        line(
          'dao:' + d.symbol,
          'Landmark',
          d.name + ' · ' + d.symbol,
          d.focus + ' · Governance profile',
          'Profile',
        ),
      )
      .join('')
  }
  function update() {
    if ($('#boardResults')) $('#boardResults').innerHTML = rows()
  }
  async function refresh(force = false, which = view) {
    if (pending[which] || (!force && Date.now() - fetched[which] < 60000)) return
    pending[which] = true
    try {
      results[which] = (await fetchJSON(which === 'daos' ? 'dao-markets' : 'staking-yields')) || {}
    } catch {
      results[which] = {}
    }
    fetched[which] = Date.now()
    pending[which] = false
    if (view === which) update()
    if (which === 'daos' && $('#daoQuote')) {
      const d = daos.find((x) => x.name === $('#modalTitle').textContent)
      if (d) $('#daoQuote').innerHTML = profileQuote(d, quote(d))
    }
  }
  function select(next) {
    view = next === 'staking' ? 'staking' : 'daos'
  }
  function changeView(next) {
    select(next)
    history.replaceState(null, '', view === 'staking' ? '#/explore/staking' : '#/explore')
    $('#products').innerHTML = content()
    $('[data-act="browse:' + view + '"]').focus({ preventScroll: true })
    refresh()
  }
  function input(el) {
    switch (el.id) {
      case 'sectorFilter':
        sector = el.value
        break
      case 'daoSort':
        sort = el.value
        break
      case 'exploreAmount':
        amount = el.value
        break
      case 'compareGoal':
        goal = el.value
        break
      case 'compareDue':
        due = el.value
        break
      case 'exploreDays':
        period = +el.value
        break
      case 'yieldSort':
        basis = el.value
        break
      default:
        return
    }
    update()
  }
  return {
    select,
    content,
    changeView,
    input,
    panel,
    search,
    refresh,
    rate,
    scenario: () => ({ sol: +amount, period, goal: +goal, due, basis: basis === 'apy' ? 'apy' : 'mean' }),
  }
}
