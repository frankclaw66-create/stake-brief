import { cache, id as jup } from './network.js'
import { identity, allPrices } from './markets.js'
import { checkID, readPool, decodeJito } from './stake.js'
import { decodeMarinade, epochInfo } from './discovery.js'
import { stakeProducts } from '../public/product.js'
export async function withPortfolio(scan) {
  const ids = ['jup', 'msol', 'jitosol', 'sol'].filter((id) =>
    id === 'jup'
      ? scan.position?.held
      : id === 'sol'
        ? scan.native?.accounts.length
        : scan.tokens?.[id]?.amount,
  )
  if (!ids.length) return scan
  const markets = {},
    states = {}
  const [ticks, clock] = await Promise.all([
    cache('ticks', 90000, allPrices),
    ids.includes('sol') ? cache('epoch', 60000, epochInfo) : null,
  ])
  await Promise.all(
    ids.map(async (id) => {
      const p = stakeProducts[id]
      const [verified, pool] = await Promise.all([
        id === 'jup' ? cache('id', 86400000, identity) : cache(id + '-identity', 86400000, () => checkID(p)),
        p?.state
          ? cache(id + '-state', 60000, () => readPool(id, id === 'msol' ? decodeMarinade : decodeJito))
          : null,
      ])
      const quote = ticks.data?.[p?.id || jup]
      if (
        verified.ok &&
        quote?.usd > 0 &&
        Number.isFinite(quote.usd) &&
        Number.isFinite(quote.last_updated_at)
      )
        markets[id] = { usd: quote.usd, at: quote.last_updated_at * 1000 }
      if (pool?.ok) states[id] = pool.data
    }),
  )
  return { ...scan, markets, states, clock: clock?.data }
}
