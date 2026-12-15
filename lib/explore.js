import { readPool, decodeJito, checkID } from './stake.js'
import { stakeProducts } from '../public/product.js'
import { allPrices } from './markets.js'
import { epochInfo, decodeMarinade } from './discovery.js'
import { cache, cg, check, request } from './network.js'
import { daos, pools } from '../public/daos.js'
const day = 86400000
const number = (n) => (Number.isFinite(n) ? n : null)
const positive = (n) => (number(n) > 0 ? n : null)
const fresh = (at, now, age) => at <= now + 60000 && now - at < age

export function markets(rows, now = Date.now()) {
  check(Array.isArray(rows))
  const data = {}
  for (const { id, symbol } of daos) {
    const matches = rows.filter((r) => r?.id === id)
    const [r] = matches
    if (matches.length !== 1 || r.symbol !== symbol.toLowerCase()) continue
    const at = Date.parse(r.last_updated)
    if (!fresh(at, now, 1800000) || !positive(r.current_price)) continue
    const points = r.sparkline_in_7d?.price
    data[symbol] = {
      at,
      price: r.current_price,
      cap: positive(r.market_cap),
      volume: number(r.total_volume) !== null && r.total_volume >= 0 ? r.total_volume : null,
      week: number(r.price_change_percentage_7d_in_currency),
      month: number(r.price_change_percentage_30d_in_currency),
      points:
        Array.isArray(points) && points.length >= 140 && points.length <= 180 && points.every(positive)
          ? points
          : [],
    }
  }
  check(Object.keys(data).length)
  return data
}
export function marketBoard() {
  return cache('dao-markets', 300000, async () =>
    markets(
      await cg(
        'coins/markets?vs_currency=usd&ids=' +
          daos.map((d) => d.id).join(',') +
          '&sparkline=true&price_change_percentage=7d,30d',
      ),
    ),
  )
}
export function yieldReading(rows, now = Date.now()) {
  check(Array.isArray(rows) && rows.length)
  const last = rows.at(-1)
  const at = Date.parse(last?.timestamp)
  const valid = (r) =>
    Number.isFinite(r?.apyBase) && r.apyBase === r.apy && r.apyBase > -100 && r.apyBase < 100 && !r.apyReward
  check(fresh(at, now, day * 1.5) && valid(last))
  // Use one reading per completed UTC day immediately preceding the latest observation.
  const history = rows.slice(-31, -1)
  const complete =
    history.length === 30 &&
    history.every(
      (v, i) => valid(v) && Math.floor(Date.parse(v.timestamp) / day) === Math.floor(at / day) - 30 + i,
    )
  return { at, apy: last.apyBase, mean: complete ? history.reduce((n, v) => n + v.apyBase, 0) / 30 : null }
}
async function yieldAndFee(id, pool) {
  const [reading, state] = await Promise.all([
    cache('yield-' + id, 900000, async () =>
      yieldReading((await request('https://yields.llama.fi/chart/' + pool)).data),
    ),
    cache(id + '-state', 60000, () => readPool(id, id === 'msol' ? decodeMarinade : decodeJito)),
  ])
  const data = state.data
  const exit = data
    ? { fee: data.fee, epoch: data.epoch, paused: !!data.paused, at: data.at, slot: data.slot }
    : null
  return [id, { ...reading, exit }]
}
export async function stakingYields() {
  const [rows, clock, ticks, identity] = await Promise.all([
    Promise.all(Object.entries(pools).map(([id, pool]) => yieldAndFee(id, pool))),
    cache('epoch', 60000, epochInfo),
    cache('ticks', 90000, allPrices),
    cache('sol-identity', 86400000, () => checkID(stakeProducts.sol)),
  ])
  const price = ticks.data?.solana,
    at = price?.last_updated_at * 1000
  const sol =
    identity.ok && positive(price?.usd) && fresh(at, Date.now(), 900000) ? { usd: price.usd, at } : null
  return { ...Object.fromEntries(rows), clock: clock.data || null, sol }
}
