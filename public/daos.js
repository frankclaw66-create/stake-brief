// Token IDs and SPL mints matched against CoinGecko's platform list on 2026-12-15.
// Solana confirmed mint account types at slot 481718030. See docs/dao-mints.json.
export const daos = [
  {
    name: 'Jupiter DAO',
    symbol: 'JUP',
    sector: 'DeFi',
    focus: 'Trading',
    id: 'jupiter-exchange-solana',
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    about:
      'Jupiter brings together trading and other financial tools on Solana. Staked JUP gives holders a vote on DAO proposals.',
    check:
      'Eligible stakers can claim quarterly Active Staking Rewards. Your share varies with the amount and time staked. Check the claim window before you exit.',
    source: 'https://vote.jup.ag/',
    related: 'jup',
  },
  {
    name: 'Jito DAO',
    symbol: 'JTO',
    sector: 'Staking',
    focus: 'Liquid staking',
    id: 'jito-governance-token',
    mint: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',
    about:
      'Jito builds staking and validator infrastructure for Solana. JTO voting power helps decide how the DAO allocates funds and runs its programs.',
    check:
      'JTO is the governance token. The SOL staking rewards and withdrawal rules in the JitoSOL brief apply to a separate token.',
    source: 'https://www.jito.network/docs/governance/jito-foundation-actions/',
    more: ['Jito proposals', 'https://forum.jito.network/'],
    related: 'jitosol',
  },
  {
    name: 'Marinade DAO',
    symbol: 'MNDE',
    sector: 'Staking',
    focus: 'Liquid staking',
    id: 'marinade',
    mint: 'MNDEFzGvMt87ueuHvVU9VcTqsAP5b3fTGPsHuuPA5ey',
    about:
      'Marinade builds Solana staking infrastructure. Staking MNDE gives you veMNDE voting power in its DAO on Realms.',
    check:
      'MNDE votes and mSOL staking have separate rules. Check how long your MNDE stays locked before voting. Only the mSOL brief below models an exit from Marinade Liquid.',
    source: 'https://docs.marinade.finance/governance/',
    related: 'msol',
  },
  {
    name: 'Pyth DAO',
    symbol: 'PYTH',
    sector: 'Infrastructure',
    focus: 'Price oracles',
    id: 'pyth-network',
    mint: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
    about:
      'Pyth delivers price data to applications across chains. Holders stake PYTH to vote on proposals that govern the network.',
    check:
      'Governance and Oracle Integrity Staking have different rules. Pyth set the oracle staking reward rate to zero on April 22, 2026. Oracle stakes can still be slashed.',
    source: 'https://docs.pyth.network/pyth-token',
    more: ['Oracle staking update', 'https://docs.pyth.network/oracle-integrity-staking'],
  },
  {
    name: 'Orca DAO',
    symbol: 'ORCA',
    sector: 'DeFi',
    focus: 'Exchange',
    id: 'orca',
    mint: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE',
    about:
      'Orca runs a decentralized exchange. Its governance portal records council elections, treasury decisions and tokenholder proposals.',
    check:
      'Check whether a proposal has actually been executed. A vote on treasury staking or buybacks doesn’t set a personal yield for ORCA holders.',
    source: 'https://governance.orca.so/',
  },
  {
    name: 'Kamino Governance',
    symbol: 'KMNO',
    sector: 'DeFi',
    focus: 'Lending',
    id: 'kamino',
    mint: 'KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS',
    about:
      'Kamino offers lending and liquidity tools on Solana. Staking KMNO gives voting power and can boost points.',
    check:
      'Voting participation can affect seasonal rewards. Points have no fixed conversion to a staking APY. Lending rates apply to separate positions.',
    source: 'https://kamino.com/governance-and-staking',
  },
  {
    name: 'Helium DAO',
    symbol: 'HNT',
    sector: 'Infrastructure',
    focus: 'Wireless networks',
    id: 'helium',
    mint: 'hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux',
    about:
      'Helium coordinates a community wireless network. The Solana voter stake registry tracks voting power through veHNT.',
    check:
      'Review the latest governance changes before locking HNT. Wireless coverage incentives depend on network participation and don’t follow from voting power alone.',
    source: 'https://docs.helium.com/network-data/solana-data/',
    more: ['Approved governance changes', 'https://www.helium.com/proposal'],
  },
  {
    name: 'Wormhole Governance',
    symbol: 'W',
    sector: 'Infrastructure',
    focus: 'Cross-chain messaging',
    id: 'wormhole',
    mint: '85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ',
    about:
      'Wormhole carries messages between chains. Its MultiGov system lets W holders delegate voting power and participate in proposals across networks including Solana.',
    check:
      'Check the chain and reward period for your W position. A past incentive program doesn’t guarantee future payouts. The mint below is specific to Solana.',
    source: 'https://wormhole.com/blog/multigov-is-now-live-on-solana-ethereum-and-any-evm-l2',
    more: ['Staking program history', 'https://wormhole.com/blog/w-staking-rewards-program'],
  },
]
export const pools = {
  msol: 'b3f93865-5ec8-4662-90a0-11808e0aa2bd',
  jitosol: '0e7d0722-9054-4907-8593-567b353c0900',
}
export function findDaos(raw) {
  const q = raw.trim(),
    lower = q.toLowerCase()
  if (!q) return []
  return daos.filter(
    (d) =>
      d.mint === q ||
      d.symbol.toLowerCase() === lower ||
      d.id === lower ||
      (lower.length >= 2 &&
        [d.name, d.symbol, d.focus, d.sector].some((s) => s.toLowerCase().startsWith(lower))),
  )
}
// Keep missing values after all valid readings, including negative returns.
export function rank(items, metric) {
  return [...items].sort((a, b) => {
    const x = metric(a),
      y = metric(b)
    if (!Number.isFinite(x)) return Number.isFinite(y) ? 1 : 0
    return Number.isFinite(y) ? y - x : -1
  })
}
export function reward(sol, days, apy) {
  if (
    !Number.isFinite(sol) ||
    sol <= 0 ||
    sol > 1e9 ||
    ![30, 90, 365].includes(days) ||
    !Number.isFinite(apy) ||
    apy <= -100
  )
    return null
  return sol * Math.expm1((Math.log1p(apy / 100) * days) / 365)
}

export function afterFee(id, sol, gain, exit, now = Date.now()) {
  if (
    !Number.isFinite(gain) ||
    !Number.isFinite(sol) ||
    sol <= 0 ||
    !Number.isFinite(exit?.fee) ||
    exit.fee < 0 ||
    exit.fee > 1 ||
    !Number.isFinite(exit.at) ||
    now - exit.at > 180000 ||
    exit.at > now + 60000
  )
    return { reason: 'Fee unavailable' }
  if (exit.paused) return { reason: 'Pool paused' }
  if (id === 'msol' && sol + gain < 1.0043) return { reason: 'Below minimum' }
  return { net: gain - (sol + gain) * exit.fee }
}
