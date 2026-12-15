import { DAY, dateKey, stakeTiming, changes, policyChanges } from './model.js'
import { stakeProducts } from './product.js'
import { reward } from './daos.js'

const number = Number.isFinite
const live = (at, now, ttl) => number(at) && at <= now + 60000 && now - at < ttl
const validRate = (v) => number(v) && v > 0
export const usd = (n) =>
  number(n) ? n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) : 'Unavailable'
export const tokens = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 9 })
export const calendarDate = (t) =>
  new Date(t).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
const pct = (n) => Number((100 * n).toFixed(4)) + '%'

export function assessment({ id, plan, holding, requiresCheck, data = {}, now = Date.now(), yieldData }) {
  const { qty, goal, due, part, mode, scenario } = plan
  const j = id === 'jup',
    native = id === 'sol',
    unit = j ? 'JUP' : stakeProducts[id].unit
  const amount = mode === 'partial' ? part : qty
  if (!validRate(amount) || amount > qty) return null
  const { clock, pool, quote } = data
  const rate = j ? quote?.asset : quote?.sol
  const stale = requiresCheck && (!holding || !live(holding.at, now, 180000))
  const pending = j && holding && !holding.locked && holding.end > 0
  const liquid = !native && !j
  const hold = liquid && plan.hold
  const request = hold ? hold.until : now
  const timing = j ? null : stakeTiming(id, clock, holding, now, request)
  const principal = amount * (pool?.rate ?? 1)
  const days = hold ? (request - now) / DAY : scenario?.period || 365
  const apy = live(yieldData?.at, now, 36 * 3600000) ? yieldData?.[scenario?.basis || 'mean'] : null
  const accrued = !hold
    ? 0
    : number(apy) && apy > -100 && apy < 100
      ? principal * Math.expm1((Math.log1p(apy / 100) * days) / 365)
      : null
  const gross = principal + accrued
  const restriction = stale
    ? 'Refresh this account to check the balance.'
    : holding?.frozen
      ? 'The token account is frozen.'
      : holding && amount > (j ? holding.held : holding.amount)
        ? 'The checked balance is below the planned amount.'
        : j && holding?.partial
          ? 'Separate partial claim times need confirmation.'
          : j && holding && !holding.locked && !pending
            ? 'No full claim date is recorded.'
            : j && !pending && !number(data.seconds)
              ? 'The current waiting period is unverified.'
              : native
                ? timing?.locked
                  ? 'This stake has a lockup.'
                  : !timing
                    ? 'Refresh the Solana epoch to check this stake.'
                    : timing?.verify
                      ? 'Confirm that the stake is inactive before withdrawing.'
                      : timing?.idle
                        ? 'Check the undelegated balance in your wallet.'
                        : ''
                : j
                  ? ''
                  : !pool ||
                      !live(pool.at, now, 180000) ||
                      !validRate(pool.rate) ||
                      !number(pool.fee) ||
                      pool.fee < 0 ||
                      pool.fee >= 1
                    ? 'The pool is unavailable.'
                    : pool.paused
                      ? 'Delayed withdrawals are paused.'
                      : id === 'jitosol' && (!clock || pool.epoch !== clock.epoch)
                        ? 'Wait for a current pool epoch.'
                        : hold && (!number(request) || days <= 0 || days > 365.001)
                          ? 'Review your planned request date. No withdrawal was initiated.'
                          : !number(accrued)
                            ? 'Refresh the staking rate to estimate future rewards.'
                            : !timing
                              ? 'Refresh the Solana epoch before planning this withdrawal.'
                              : id === 'msol' && gross + 1e-10 < 1.0043
                                ? 'Below the 1.0043 SOL delayed withdrawal minimum.'
                                : ''
  const stay = mode === 'stay'
  const when =
    stay || restriction ? null : j ? (pending ? holding.end : now + data.seconds * 1000) : timing?.at
  const net = stay || restriction ? null : j || native ? amount : gross * (1 - pool.fee)
  const value = validRate(rate) && (j || live(quote?.solAt, now, 900000)) && number(net) ? net * rate : null
  const margin = validRate(goal) && number(value) ? value - goal : null
  const late = when && due && dateKey(Math.max(now, when)) > due
  const title = stay
    ? 'No withdrawal planned'
    : restriction
      ? 'Check this position first'
      : due && due < dateKey(now)
        ? 'Your target date has passed'
        : late
          ? 'The estimated exit misses your date'
          : margin !== null && margin < -0.005
            ? 'Below your target at today’s price'
            : !when
              ? 'Withdrawal timing is unverified'
              : native
                ? 'Cooldown needs confirmation'
                : !number(value)
                  ? 'Current value unavailable'
                  : due && number(margin)
                    ? dateKey(when) === due
                      ? 'The estimate lands on your deadline'
                      : 'On track at today’s price'
                    : due
                      ? 'Within your target date'
                      : number(margin)
                        ? 'Within your value target'
                        : pending && when <= now
                          ? 'Recorded cooldown ended'
                          : 'Your estimated exit'
  const gap =
    margin === null
      ? ''
      : Math.abs(margin) < 0.005
        ? 'At your target.'
        : usd(Math.abs(margin)) + (margin < 0 ? ' below' : ' above') + ' your target.'
  const timingText = stay
    ? 'Your position stays staked.'
    : restriction ||
      (!when
        ? 'Check the latest network status.'
        : native
          ? 'The next epoch is a checkpoint. Full cooldown can take longer.'
          : pending
            ? 'Use the recorded request and confirm claim status in Jupiter.'
            : j
              ? 'Assumes a new request now. Claim manually after the wait.'
              : hold
                ? 'Request around ' +
                  calendarDate(request) +
                  ' UTC, then wait for the estimated epoch boundary. Timing may shift.'
                : 'Assumes a delayed exit requested now. Actual claim time can vary.')
  const gain = liquid && !restriction ? (hold ? accrued : reward(principal, days, apy)) : null
  const earn = j
    ? 'JUP rewards vary each quarter.'
    : native
      ? 'Rewards depend on validator performance and commission.'
      : number(gain)
        ? (hold
            ? 'Estimated rewards over the remaining ' + +days.toFixed(2) + ' days: '
            : 'Holding instead for ' + days + ' days could earn ') +
          tokens(+gain.toFixed(6)) +
          ' SOL at ' +
          apy.toFixed(2) +
          '% APY before exit fees.'
        : restriction
          ? 'Exit estimate withheld pending verification.'
          : 'Staking yield is unavailable.'
  return {
    id,
    unit,
    title,
    amount,
    when,
    timing: restriction ? null : timing,
    request: restriction ? null : request,
    fee: liquid && !restriction ? gross * pool.fee : null,
    net,
    value,
    margin,
    restriction,
    late,
    stay,
    earn,
    days,
    apy,
    gain,
    pending,
    warning: !!(restriction || late || margin < -0.005 || (!stay && (!when || native || !number(value)))),
    timingText,
    gap,
    netUnit: j ? 'JUP' : 'SOL',
    dateLabel: native ? 'Next epoch' : pending ? 'Recorded claim' : 'Estimated claim',
  }
}

export function changeImpact(id, watch, current, quote, now = Date.now()) {
  const prev = id === 'jup' ? watch?.chain : watch?.baseline
  if (!prev || !current || !(current.slot > prev.slot) || !live(current.at, now, 180000)) return null
  const dif = id === 'jup' ? changes(prev, current) : policyChanges(prev, current)
  if (!dif?.length) return null
  if (id === 'jup' && dif.some((d) => d.k === 'seconds') && [prev.seconds, current.seconds].every(number)) {
    const delta = current.seconds - prev.seconds
    const days = +(Math.abs(delta) / 86400).toFixed(3)
    const title =
      days + ' ' + (days === 1 ? 'day' : 'days') + (delta > 0 ? ' longer' : ' sooner') + ' for a new request'
    const before = now + prev.seconds * 1000,
      after = now + current.seconds * 1000
    const oldOK = dateKey(before) <= watch.plan.due,
      newOK = dateKey(after) <= watch.plan.due
    return {
      title,
      body:
        calendarDate(before) +
        ' → ' +
        calendarDate(after) +
        '. ' +
        (watch.end
          ? 'Existing requests use the recorded escrow time.'
          : oldOK !== newOK
            ? newOK
              ? 'A new request could now meet your date.'
              : 'A new request would now miss your date.'
            : 'Both estimates assume a new request today.') +
        ' The rule alone doesn’t change your JUP balance.',
    }
  }
  if (
    id !== 'sol' &&
    dif.some((d) => d.k === 'fee') &&
    validRate(current.rate) &&
    [prev.fee, current.fee].every((v) => number(v) && v >= 0 && v <= 1)
  ) {
    const gross = watch.qty * current.rate
    const delta = gross * (prev.fee - current.fee)
    const dollars =
      validRate(quote?.sol) && live(quote.solAt, now, 900000) ? Math.abs(delta) * quote.sol : null
    return {
      delta,
      dollars,
      title: tokens(Math.abs(+delta.toFixed(9))) + ' SOL ' + (delta < 0 ? 'less' : 'more') + ' after fees',
      body:
        pct(prev.fee) +
        ' → ' +
        pct(current.fee) +
        ' on ' +
        tokens(watch.qty) +
        ' ' +
        stakeProducts[id].unit +
        '. ' +
        (number(dollars)
          ? usd(dollars) + ' difference at the displayed SOL quote. '
          : 'USD comparison unavailable. ') +
        'Both estimates use today’s conversion rate. ' +
        (current.paused
          ? 'Withdrawals are paused.'
          : id === 'msol' && gross + 1e-10 < 1.0043
            ? 'Below the delayed exit minimum.'
            : 'Actual proceeds can vary.'),
    }
  }
  return {
    title: 'Review the updated terms',
    body:
      id === 'sol'
        ? 'Authority, delegation or lockup changes can affect your ability to withdraw. Check the account before acting.'
        : 'Check the changed fields below. Their effect on your proceeds can’t be priced from these readings.',
  }
}

export function portfolio(scan, now = Date.now()) {
  const { position: p, tokens: t, native: n, markets = {}, states = {} } = scan
  const direct = scan.direct || scan.error === 'escrow'
  const partial =
    (!direct && (!t || !n || (!p?.owner && p?.error !== 'missing'))) || n?.count > n?.accounts.length
  const rows = []
  function add(id, qty, at, label, action) {
    if (!(qty > 0)) return
    const q = markets[id]
    const value = live(at, now, 180000) && live(q?.at, now, 900000) && validRate(q?.usd) ? qty * q.usd : null
    rows.push({ id, qty, at, label, action, value, quoteAt: q?.at })
  }
  if (p?.held)
    add(
      'jup',
      p.held,
      p.at,
      p.frozen
        ? 'Frozen'
        : p.partial
          ? 'Partial request · verify dates'
          : p.locked
            ? 'Staked'
            : !p.end
              ? 'Check status'
              : p.end <= p.at
                ? 'Cooldown ended · confirm claim'
                : 'Cooling until ' + calendarDate(p.end),
      'useStake',
    )
  for (const id of ['msol', 'jitosol']) {
    const h = t?.[id],
      pool = states[id]
    if (h?.amount)
      add(
        id,
        h.amount,
        t.at,
        h.frozen
          ? 'Frozen'
          : !pool ||
              !live(pool.at, now, 180000) ||
              !validRate(pool.rate) ||
              !number(pool.fee) ||
              pool.fee < 0 ||
              pool.fee >= 1
            ? 'Pool unavailable'
            : pool.paused
              ? 'Pool paused'
              : id === 'msol' && pool.rate * h.amount < 1.0043
                ? 'Below delayed minimum'
                : 'Held · delayed exit available to model',
        h.frozen ? null : 'useToken:' + id,
      )
  }
  const clock = scan.clock
  n?.accounts?.forEach((h, i) => {
    const timing = stakeTiming('sol', clock, h, now)
    const label = !timing
      ? 'Status unconfirmed'
      : timing.locked
        ? 'Locked'
        : timing.idle
          ? 'Undelegated · check wallet'
          : timing.verify
            ? 'Verify inactivity'
            : h.deactivated !== null
              ? 'Deactivating · check ' + calendarDate(timing.at)
              : 'Delegated'
    add('sol', h.amount, h.at, label, 'useNative:' + i)
  })
  const priced = rows.filter((x) => number(x.value))
  return {
    rows,
    partial: partial || priced.length !== rows.length,
    total: priced.length ? priced.reduce((v, r) => v + r.value, 0) : null,
    oldest: priced.length ? Math.min(...priced.map((r) => r.quoteAt)) : null,
    deadline: p?.end && !p.partial && !p.frozen && !p.locked && p.end > p.at ? p.end : null,
  }
}

// Earliest whole day when compound staking growth covers a fee on the entire redemption.
export function breakEven(apy, fee) {
  if (!number(apy) || !number(fee) || apy <= -100 || fee < 0 || fee >= 1) return null
  if (fee === 0) return 0
  if (apy <= 0) return Infinity
  return Math.ceil((-365 * Math.log1p(-fee)) / Math.log1p(apy / 100) - 1e-10)
}
