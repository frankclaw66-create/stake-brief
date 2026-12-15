export const DAY = 86400000
export const dateKey = (t) => new Date(t).toISOString().slice(0, 10)
export function span(seconds) {
  const unit =
    seconds % 86400 === 0
      ? ['day', 86400]
      : seconds % 3600 === 0
        ? ['hour', 3600]
        : seconds % 60 === 0
          ? ['minute', 60]
          : ['second', 1]
  let n = seconds / unit[1]
  return n + ' ' + unit[0] + (n === 1 ? '' : 's')
}
export function returns(rows, n) {
  if (!Array.isArray(rows) || n < 1 || n >= rows.length || !Number.isInteger(n)) return []
  return rows
    .slice(n)
    .map(([end, v], i) => ({ start: rows[i][0], end, r: v / rows[i][1] - 1 }))
    .filter((x) => x.end - x.start === n * DAY && Number.isFinite(x.r))
}
export function project({ qty, part, goal, due, mode }, usd, start, seconds, end) {
  const amount = mode === 'partial' ? part : qty
  if (!(amount > 0 && qty >= amount && usd > 0 && goal > 0) || !Number.isFinite(Date.parse(due))) return null
  const when = mode === 'stay' ? null : end || start + seconds * 1000
  const days = when === null ? null : (Date.parse(due) - Date.parse(dateKey(when))) / DAY
  return { amount, value: usd * amount, delta: usd * amount - goal, floor: goal / amount, when, days }
}
export const fields = {
  seconds: 'Standard waiting period',
  minimum: 'Minimum duration parameter',
  multiplier: 'Voting multiplier',
  threshold: 'Activation threshold in base units',
  mintAuthority: 'Mint authority',
  freezeAuthority: 'Freeze authority',
  upgradeAuthority: 'Upgrade authority',
  deploySlot: 'Program deployment slot',
}
export function changes(old, current) {
  if (!old || !current) return null
  return Object.keys(fields)
    .filter((k) => old[k] !== current[k])
    .map((k) => ({ k, label: fields[k], before: old[k], after: current[k] }))
}
export const validQty = (n) => Number.isFinite(n) && n >= 0.000001 && n < 1e9 && +n.toFixed(6) === n
export const validUSD = (n) => Number.isFinite(n) && n >= 0.01 && n < 1e10 && +n.toFixed(2) === n
export function validPlan(p) {
  return (
    !!p &&
    validQty(p.qty) &&
    validUSD(p.goal) &&
    ['custom', 'sample', 'wallet'].includes(p.type) &&
    ['partial', 'full', 'stay'].includes(p.mode) &&
    (p.mode !== 'partial' || (validQty(p.part) && p.part < p.qty)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.due) &&
    Number.isFinite(Date.parse(p.due))
  )
}

export function estimateEpoch(clock, now) {
  if (!clock || now - clock.at > 180000) return null
  const period = clock.slotsInEpoch * clock.ms
  const next = clock.at + (clock.slotsInEpoch - clock.slotIndex) * clock.ms
  if (next <= now) return null
  const late = next - now <= 7200000
  return {
    late,
    number: clock.epoch + (late ? 2 : 1),
    at: Math.round(next + (late ? period : 0)),
    progress: 100 * (1 - (next - now) / period),
  }
}
export function redeem(qty, pool) {
  if (
    !pool ||
    pool.paused ||
    !Number.isFinite(qty) ||
    qty <= 0 ||
    qty > 9000000 ||
    Number(qty.toFixed(9)) !== qty
  )
    return null
  const gross = qty * pool.rate
  return { gross, net: gross * (1 - pool.fee), below: gross < 1.0043 }
}

export const monitored = {
  fee: 'Delayed withdrawal fee',
  rewardFee: 'Staking reward fee',
  paused: 'Program paused',
  admin: 'Configuration authority',
  pauseAuthority: 'Pause authority',
  mintAuthority: 'Mint authority',
  freezeAuthority: 'Freeze authority',
  upgrade: 'Upgrade authority',
  deployed: 'Program deployment slot',
  owner: 'Withdrawal authority',
  staker: 'Stake authority',
  vote: 'Vote account',
  activated: 'Activation epoch',
  deactivated: 'Deactivation epoch',
  unlock: 'Time lock',
  lockEpoch: 'Epoch lock',
}
export function policyChanges(before, after) {
  if (
    !before ||
    !after ||
    !Number.isSafeInteger(after.slot) ||
    !Number.isSafeInteger(before.slot) ||
    after.slot <= before.slot
  )
    return null
  const keys = Object.keys(monitored).filter((k) => k in before || k in after)
  if (!keys.length || keys.some((k) => !(k in before) || !(k in after))) return null
  return keys
    .filter((k) => before[k] !== after[k])
    .map((k) => ({ k, label: monitored[k], before: before[k], after: after[k] }))
}
export function stakeTiming(id, clock, account, now, request = now) {
  if (
    !clock ||
    now - clock.at >= 180000 ||
    clock.at > now + 60000 ||
    request < now ||
    ![clock.at, clock.ms, clock.slotsInEpoch, clock.slotIndex, clock.epoch, request].every(Number.isFinite) ||
    clock.ms <= 0 ||
    clock.slotIndex < 0 ||
    clock.slotIndex >= clock.slotsInEpoch
  )
    return null
  const boundary = clock.at + (clock.slotsInEpoch - clock.slotIndex) * clock.ms
  if (boundary <= now) return null
  // Estimate future boundaries from a fresh observation.
  const duration = clock.slotsInEpoch * clock.ms
  const offset = Math.max(0, Math.floor((request - boundary) / duration) + 1)
  const next = boundary + offset * duration
  const extra = id === 'msol' && next - request <= 7200000
  const at = Math.round(next + (extra ? clock.slotsInEpoch * clock.ms : 0))
  const result = {
    at,
    epoch: clock.epoch + offset + (extra ? 2 : 1),
    extra,
    progress: 100 * (1 - (boundary - now) / (clock.slotsInEpoch * clock.ms)),
  }
  if (id === 'sol' && account) {
    if (account.unlock > now || account.lockEpoch > clock.epoch) return { ...result, at: null, locked: true }
    if (!account.delegated) return { ...result, at: null, idle: true }
    if (account.deactivated !== null && account.deactivated < clock.epoch)
      return { ...result, at: null, verify: true }
  }
  return result
}
export function replayFee(qty, rate, change) {
  if (!(qty > 0 && rate > 0 && change?.before >= 0 && change.after >= 0)) return null
  const gross = qty * rate
  return {
    before: gross * change.before,
    after: gross * change.after,
    difference: gross * (change.after - change.before),
  }
}

// Gross JitoSOL minted in a stake-account conversion, before any early claim fee.
// Illustrations model whole hours and exclude token-account rounding.
export function earlyClaim(amount, hours, event) {
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !Number.isFinite(hours) ||
    hours < 0 ||
    event?.kind !== 'deposit'
  )
    return null
  const fraction = Math.max(0, 1 - (hours * 3600) / event.seconds)
  const rate = (event.bps / 10000) * fraction
  return { rate, fee: amount * rate, received: amount * (1 - rate) }
}
// First boundary only. Hold the effective stake and total deactivation demand
// constant so the comparison isolates the protocol parameter.
export function cooldownExample(amount, scenario, event) {
  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    event?.kind !== 'network' ||
    !['observed', 'stress'].includes(scenario)
  )
    return null
  const demand = scenario === 'stress' ? 0.2 : Number(event.deactivating) / Number(event.effective)
  const cooled = (rate) => Math.min(1, rate / demand) * amount
  return {
    demand,
    before: cooled(event.before),
    after: cooled(event.after),
    remaining: amount - cooled(event.after),
  }
}
