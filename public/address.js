// Base58 text can look like a key without decoding to exactly 32 bytes.
export function publicKey(s) {
  if (typeof s !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return false
  let n = 0n
  for (const c of s)
    n = n * 58n + BigInt('123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(c))
  return s.match(/^1*/)[0].length + (n === 0n ? 0 : Math.ceil(n.toString(16).length / 2)) === 32
}
export function decimal(raw, places) {
  const n = String(raw).padStart(places + 1, '0')
  const whole = places ? n.slice(0, -places) : n
  const frac = places ? n.slice(-places).replace(/0+$/, '') : ''
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? '.' + frac : '')
}
const descriptions = {
  system: [
    'System account',
    'This address can hold SOL and control token accounts. The chain cannot confirm who controls it.',
  ],
  missing: [
    'No mainnet account found',
    'No account was stored at this address at the recorded slot. It can still be an authority for other accounts.',
  ],
  systemData: ['System-owned data', 'This account holds data. A wallet balance alone would not explain it.'],
  program: [
    'Executable program',
    'Solana can execute this program. Its loader controls how the code can be updated.',
  ],
  programData: ['Program data', 'This record stores deployed code and its upgrade settings.'],
  data: [
    'Program-owned account',
    'The owner program controls this data. Its purpose and withdrawal rules need a verified decoder.',
  ],
  mint: [
    'Token mint',
    'This address defines a token. Its supply is separate from the balances in individual token accounts.',
  ],
  token: [
    'Token account',
    'This account holds one type of token. Its authority and mint are separate addresses.',
  ],
  multisig: ['Token multisig', 'This account sets a signature threshold for token instructions.'],
  tokenData: [
    'Token program data',
    'The token program owns this account. Its exact type could not be verified.',
  ],
  stake: [
    'Native stake account',
    'The stake authority manages delegation. The withdrawal authority controls withdrawals subject to lockups and cooldown.',
  ],
}
const spl = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const cg = 'https://www.coingecko.com/'
export function addressCard(r, { esc, ext, btn, pair, stamp, clipped, money, explorer }, compact = false) {
  const [type, summary] = descriptions[r.kind]
  const amount = (n) => (n > 0 && n < 0.01 ? '&lt; $0.01' : money(n))
  const name = r.market?.symbol || r.symbol
  const title = r.kind === 'mint' && name ? esc(name) + ' · ' + type : type
  const main = (v, k) => `<div class="readStat"><small>${k}</small><strong>${v}</strong></div>`
  const inspect = (a, label = clipped(a)) => btn('inspectLink:' + a, esc(label), 'ArrowRight', 'link')
  const auth = (k, a) => pair(k, a === null ? 'None recorded' : inspect(a))
  const source = (q, id) =>
    `<small>${ext(id ? cg + 'en/coins/' + id : cg, 'CoinGecko')} · ${stamp(q.at)}</small>`
  const hint = (s) => `<p class="readHint">${s}</p>`
  const sol = r.lamports / 1e9
  let figures = '',
    body = '',
    extra = ''
  if (r.kind === 'mint' || r.kind === 'token') {
    const q = r.market?.quote
    const nativeMint = r.mint === 'So11111111111111111111111111111111111111112'
    const t = r.kind === 'mint'
    const units = decimal(t ? r.supply : r.raw, r.decimals)
    const value = q && (q.usd * Number(r.raw)) / 10 ** r.decimals
    figures =
      main(units, t ? 'Mint supply' : 'Token balance') +
      main(
        q
          ? t
            ? q.usd < 0.000001
              ? '$' + q.usd.toPrecision(4)
              : money(q.usd, q.usd < 1 ? 6 : 2)
            : amount(value)
          : 'Unavailable',
        t ? 'Unit price' : 'Market value',
      )
    body += q ? source(q, r.market.id) : hint('No fresh CoinGecko price verified for this mint.')
    if (r.market)
      body += pair(
        'CoinGecko asset',
        esc(r.market.name) + (r.market.name === r.market.symbol ? '' : ' · ' + esc(r.market.symbol)),
      )
    if (t && q && Number.isFinite(r.market.change))
      body += pair('Price move · 24h', r.market.change.toFixed(2) + '%')
    if (nativeMint && t)
      body += hint('Wrapped SOL uses a native mint. This supply field does not measure SOL in circulation.')
    body +=
      pair('Token standard', r.program === spl ? 'SPL Token' : 'Token-2022') + pair('Decimals', r.decimals)
    if (t) {
      body += auth('Mint authority', r.mintAuthority) + auth('Freeze authority', r.freezeAuthority)
      body += hint(
        (r.mintAuthority
          ? 'The mint authority can issue more units. '
          : 'No standard mint authority is set. ') +
          (r.freezeAuthority
            ? 'The freeze authority can restrict token accounts.'
            : 'No standard freeze authority is set.'),
      )
      if (r.metadata) body += pair('Self-reported name', esc(r.metadata))
    } else {
      body +=
        auth('Token mint', r.mint) +
        auth('Token owner', r.holder) +
        pair('Account state', r.frozen ? 'Frozen' : 'Initialized') +
        auth('Delegate', r.delegate) +
        auth('Close authority', r.closeAuthority)
      if (r.frozen)
        body += hint('The account is frozen. The balance does not show an amount available to transfer.')
    }
    if (r.extensions.length)
      body += `<details><summary>Token extensions · ${r.extensions.length}</summary><p>${r.extensions.map(esc).join(', ')}</p><small>Extensions may change transfer rules or displayed balances. Quantities here use the base units and decimals.</small></details>`
  } else if (r.kind === 'system' || r.kind === 'stake') {
    figures =
      main(decimal(r.lamports, 9) + ' SOL', r.kind === 'stake' ? 'Account balance' : 'Native balance') +
      main(r.sol ? amount(sol * r.sol.usd) : 'Unavailable', 'SOL value')
    if (r.sol) body += source(r.sol)
    if (r.stake) {
      const s = r.stake
      body +=
        auth('Stake authority', s.staker) +
        auth('Withdrawal authority', s.owner) +
        auth('Validator vote account', s.vote) +
        pair('Delegation recorded', s.delegated ? 'Yes' : 'No')
      if (s.unlock > 0) body += pair('Lockup timestamp', stamp(s.unlock))
      if (s.lockEpoch) body += pair('Lockup epoch', s.lockEpoch)
      if (s.deactivated !== null) body += pair('Deactivation epoch', s.deactivated)
      body += hint(
        'The account balance includes any rent reserve. Check the stake status before planning a withdrawal.',
      )
    }
  } else if (['program', 'programData'].includes(r.kind)) {
    if (r.link) body += auth('Code account', r.link)
    if (r.upgrade) {
      body +=
        pair('Last deployment slot', r.upgrade.deployed.toLocaleString('en-US')) +
        auth('Upgrade authority', r.upgrade.authority)
      body += hint(
        r.upgrade.authority
          ? 'The recorded authority can replace the deployed code. This check does not identify who controls that authority.'
          : 'No upgrade authority remains under this loader. Other accounts may still control settings.',
      )
    } else body += hint('Upgrade permissions could not be established for this program.')
  } else if (r.kind === 'multisig') body += pair('Signatures required', r.required + ' of ' + r.signers)
  if (['system', 'missing'].includes(r.kind)) {
    const w = r.wallet
    if (!w?.slots.length) extra = hint('Token holdings unavailable. No balance conclusion can be drawn.')
    else {
      const priced = w.rows.filter((x) => x.quote)
      const total = priced.reduce((n, x) => n + (x.quote.usd * Number(x.raw)) / 10 ** x.decimals, 0)
      const row = (x) =>
        `<div class="readHolding"><div>${inspect(x.mint, x.symbol || clipped(x.mint))}<small>${decimal(x.raw, x.decimals)}${x.frozen ? ' · Frozen account' : ''}</small></div><strong>${x.quote ? amount((x.quote.usd * Number(x.raw)) / 10 ** x.decimals) : 'Unpriced'}</strong></div>`
      extra = `<section><h3>Token holdings · ${w.count}${w.incomplete ? ' found' : ''}</h3>${w.incomplete ? hint('Partial scan. Some token accounts could not be checked.') : ''}
    ${w.count > w.rows.length ? hint('Showing ' + w.rows.length + ' of ' + w.count + ' nonzero token balances.') : ''}
    ${priced.length ? pair('Priced tokens only', amount(total)) + source({ at: Math.min(...priced.map((x) => x.quote.at)) }) : ''}
    ${w.rows.slice(0, 4).map(row).join('')}${w.rows.length > 4 ? `<details><summary>Show ${w.rows.length - 4} more</summary>${w.rows.slice(4).map(row).join('')}</details>` : ''}
    <small>${priced.length} of ${w.rows.length} shown have prices. Native SOL and staking positions are separate. Token read slots · ${w.slots.join(', ')}.</small></section>`
    }
  }
  const recent = r.activity
    ?.map(
      (t) =>
        `<div class="readTx">${ext('https://explorer.solana.com/tx/' + t.signature, clipped(t.signature))}<span>${t.failed ? 'Failed' : 'Succeeded'} · ${t.at ? stamp(t.at) : 'Slot ' + t.slot}</span></div>`,
    )
    .join('')
  const provenance = `<section><h3>On-chain record</h3>${r.program ? auth('Owner program', r.program) + pair('Executable', r.executable ? 'Yes' : 'No') + pair('Data size', r.space.toLocaleString('en-US') + ' bytes') : ''}
 ${pair('Finalized slot', r.slot.toLocaleString('en-US'))}${r.tokenSlot ? pair('Token read slot', r.tokenSlot.toLocaleString('en-US')) : ''}${r.upgrade?.slot ? pair('Code read slot', r.upgrade.slot.toLocaleString('en-US')) : ''}
 <small>Solana mainnet · ${stamp(r.at)}</small></section>
 <section><h3>Recent activity</h3>${recent || hint(r.activity ? 'No recent records returned.' : 'Activity unavailable.')}${recent ? '<small>Transactions mentioning this address. Inclusion does not prove the address signed.</small>' : ''}</section>`
  const scan = ['system', 'missing', 'stake', 'data', 'systemData'].includes(r.kind)
  return `<article class="addressCard ${compact ? 'compactRead' : ''}">
 <div class="readHead"><div><small>Solana mainnet · Read-only</small><h2>${title}</h2></div>${compact ? '' : btn('inspectRefresh:' + r.address, 'Refresh', 'RefreshCw', 'link')}</div>
 <div class="readKey">${ext(explorer(r.address), r.address)}${btn('copyRead:' + r.address, 'Copy', 'Copy', 'link')}</div>
 <p>${summary}</p>
 <div class="readColumns"><div>${figures ? '<div class="readStats">' + figures + '</div>' : ''}${body}${extra}
 ${!compact && scan ? btn('scanRead:' + r.address, 'Check staking positions', 'Wallet', 'btn primary') : ''}</div><div>${provenance}</div></div>
 <small>Only decoded fields are shown. This is not a safety rating. Staking terms require a verified product match.</small></article>`
}
