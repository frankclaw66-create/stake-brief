import { id, request, cg, check, cache } from './network.js'
import { addrs as a } from '../public/product.js'
import { isAddress } from '@solana/addresses'
const gt = 'https://api.geckoterminal.com/api/v2/networks/solana/tokens/' + a.mint
const valid = (v) => Number.isFinite(v) && v > 0
export async function identity() {
  const data = await cg(
    'coins/' +
      id +
      '?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false&sparkline=false',
  )
  check(data.id === id && data.symbol.toLowerCase() === 'jup' && data.platforms.solana === a.mint)
  return { id, mint: data.platforms.solana }
}
export async function allPrices() {
  return cg(
    'simple/price?ids=' + id + ',msol,jito-staked-sol,solana&vs_currencies=usd&include_last_updated_at=true',
  )
}
export async function quote(response) {
  const v = (response || (await allPrices()))[id]
  const at = v.last_updated_at * 1000
  check(valid(v.usd) && valid(at) && at <= Date.now() + 60000 && at > Date.now() - 900000)
  return { usd: v.usd, at }
}
export async function history(asset = id) {
  const days = await cg('coins/' + asset + '/market_chart?vs_currency=usd&days=90&interval=daily')
  const rows = days.prices.filter(([t]) => t % 86400000 === 0 && t <= Date.now()).slice(-90)
  check(
    rows.length >= 80 &&
      rows.at(-1)[0] > Date.now() - 172800000 &&
      rows.every(([t, v], i) => valid(v) && (!i || t - rows[i - 1][0] === 86400000)),
  )
  return rows
}
export async function holders() {
  const t = (await request(gt + '/info')).data.attributes
  check(t.address === a.mint && Number.isSafeInteger(t.holders.count))
  const keys = ['top_10', '11_20', '21_40', 'rest']
  const shares = keys.map((k) => Number(t.holders.distribution_percentage[k]))
  check(shares.every((x) => x >= 0 && x <= 100) && Math.abs(shares.reduce((a, b) => a + b) - 100) < 0.1)
  const at = Date.parse(t.holders.last_updated)
  check(valid(at))
  return { count: t.holders.count, shares, at }
}
export async function pools() {
  const rows = (await request(gt + '/pools?page=1')).data
  const accepted = []
  for (const item of rows) {
    const v = item.attributes,
      r = item.relationships
    if (r.base_token.data.id !== 'solana_' + a.mint || !isAddress(v.address)) continue
    const pair = {
      solana_So11111111111111111111111111111111111111112: 'SOL',
      solana_EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: 'USDC',
    }[r.quote_token.data.id]
    const dex = r.dex.data.id
    if (!pair || !/^[a-z0-9_-]{2,35}$/i.test(dex)) continue
    const tvl = +v.reserve_in_usd,
      volume = +v.volume_usd.h24,
      price = +v.base_token_price_usd
    if (!valid(tvl) || v.volume_usd.h24 == null || !Number.isFinite(volume) || volume < 0 || !valid(price))
      continue
    accepted.push({
      title: dex[0].toUpperCase() + dex.slice(1) + ' JUP / ' + pair + ' (' + v.address.slice(0, 5) + ')',
      tvl,
      volume,
      price,
      id: v.address,
    })
  }
  check(accepted.length)
  return accepted.sort((a, b) => b.tvl - a.tvl).slice(0, 5)
}
export async function market() {
  const [distribution, venues] = await Promise.all([
    cache('holders', 900000, holders),
    cache('pools', 300000, pools),
  ])
  return { distribution, venues }
}
