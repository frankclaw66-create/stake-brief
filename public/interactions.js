import { createSpring, soft } from './d3motion-core.js'

// Sample the supplied solver once per preset. Native timelines handle the playback.
const trajectories = new Map()
function trajectory(kind) {
  if (!trajectories.has(kind)) {
    const spring = createSpring(0, kind)
    spring.setTarget(1)
    const steps = [0]
    for (let i = 0; i < 90; i++) {
      steps.push(spring.step(1 / 120))
      if (spring.isSettled(0.005)) break
    }
    steps.push(1)
    trajectories.set(kind, steps)
  }
  return trajectories.get(kind)
}
let reduced
const enabled = () => reduced && !reduced.matches
const playing = new Set()
function play(el, frames, duration, delay = 0) {
  if (!enabled() || !el?.animate) return
  const animation = el.animate(frames, { duration, delay, fill: 'backwards' })
  playing.add(animation)
  animation.oncancel = animation.onfinish = () => playing.delete(animation)
  return animation
}
function rise(el, dist, delay = 0) {
  const values = trajectory('soft')
  play(
    el,
    values.map((v, i) => ({
      opacity: 0.5 + 0.5 * soft(i / (values.length - 1)),
      transform: `translateY(${dist * (1 - v)}px)`,
    })),
    405,
    delay,
  )
}
export function enterPage() {
  if (!enabled()) return
  const main = document.querySelector('#main')
  const panels = main.querySelectorAll('.discovery,#products,.pageHead,.grid>.card,.grid>.col,.verdict')
  panels.forEach((el, i) => {
    if (i < 7) rise(el, 8, Math.min(i * 27, 105))
  })
}

const oldPositions = new Map()
const tracks = ['#nav', '.boardTabs', '.segment', '.tabs', '.watchTabs']
function gliders() {
  for (const selector of tracks) {
    const track = document.querySelector(selector)
    const current = track?.querySelector(
      ':scope > .active,:scope > .on,:scope > .primary,:scope > [aria-pressed="true"]',
    )
    if (!current || !current.offsetWidth) {
      oldPositions.delete(selector)
      continue
    }
    const x = current.offsetLeft,
      width = current.offsetWidth,
      y = current.offsetTop,
      height = current.offsetHeight
    const id = current.dataset.act
    const prev = oldPositions.get(selector)
    const info = { x, width, y, height, id }
    let pill = track.querySelector('.glider')
    if (pill && prev && Object.keys(info).every((k) => info[k] === prev[k])) continue
    oldPositions.set(selector, info)
    if (!pill) {
      pill = document.createElement('i')
      pill.setAttribute('aria-hidden', 'true')
      pill.className = 'glider'
      track.append(pill)
    }
    Object.assign(pill.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' })
    if (!prev || prev.id === id || !enabled()) continue
    const movingRight = x > prev.x
    const a = trajectory(movingRight ? 'trail' : 'lead'),
      b = trajectory(movingRight ? 'lead' : 'trail')
    const values = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => {
      const left = (prev.x - x) * (1 - (a[i] ?? 1))
      const right = (prev.x + prev.width - x - width) * (1 - (b[i] ?? 1))
      const sy = (prev.y - y) * (1 - (a[i] ?? 1))
      return {
        transform: `translate(${left}px,${sy}px) scaleX(${Math.max(0.2, (width + right - left) / width)})`,
      }
    })
    play(pill, values, 490)
    if (current.firstElementChild?.tagName.toLowerCase() === 'svg')
      play(
        current.firstElementChild,
        trajectory('pop').map((v) => ({ scale: String(0.83 + 0.17 * v) })),
        450,
      )
  }
}
function pointerMotion() {
  const x = createSpring(0, 'follow'),
    y = createSpring(0, 'follow')
  let frame, last, hero
  function tick(t) {
    if (!hero?.isConnected || !enabled()) {
      if (hero) hero.style.removeProperty('translate')
      frame = null
      return
    }
    const dt = last ? Math.min((t - last) / 1000, 0.05) : 1 / 60
    last = t
    hero.style.translate = `${x.step(dt)}px ${y.step(dt)}px`
    if (x.isSettled() && y.isSettled()) {
      frame = null
      return
    }
    frame = requestAnimationFrame(tick)
  }
  function move(e) {
    if (!enabled() || e.pointerType !== 'mouse') return
    const area = e.target.closest?.('.discovery')
    if (area) {
      hero = area.querySelector('figure img')
      const r = area.getBoundingClientRect()
      x.setTarget(12 * ((e.clientX - r.left) / r.width - 0.5), 'follow')
      y.setTarget(8 * ((e.clientY - r.top) / r.height - 0.5), 'follow')
    } else if (hero && (!x.isSettled() || !y.isSettled() || Math.abs(x.value) + Math.abs(y.value) > 0.002)) {
      x.setTarget(0, 'settle')
      y.setTarget(0, 'settle')
    } else return
    if (!frame) {
      last = 0
      frame = requestAnimationFrame(tick)
    }
  }
  document.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerleave', move)
  let pressed
  function lift() {
    if (!pressed) return
    const { el, anim } = pressed
    pressed = null
    const start = Number(getComputedStyle(el).scale) || 1
    anim?.cancel()
    if (el.isConnected)
      play(
        el,
        trajectory('settle').map((p) => ({ scale: String(start + (1 - start) * p) })),
        380,
      )
  }
  document.addEventListener('pointerdown', (e) => {
    if (!enabled() || e.button !== 0) return
    const el = e.target.closest('button:not(:disabled),#nav a')
    if (!el) return
    lift()
    const f = el.offsetWidth > 300 ? 0.991 : 0.966
    const anim = play(
      el,
      trajectory('follow').map((v) => ({ scale: String(1 - (1 - f) * v) })),
      200,
    )
    if (anim) anim.effect.updateTiming({ fill: 'both' })
    pressed = { el, anim }
  })
  for (const event of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(event, lift)
  reduced.addEventListener?.('change', () => {
    if (!enabled()) {
      lift()
      for (const animation of playing) animation.cancel()
      hero?.style.removeProperty('translate')
    }
  })
}
export function setupMotion() {
  if (typeof window.matchMedia !== 'function' || !window.Element.prototype.animate) return
  reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const dialog = document.querySelector('#dialog')
  const observer = new MutationObserver((mutations) => {
    if (!dialog?.isConnected) return
    gliders()
    for (const m of mutations) {
      if (!enabled()) continue
      if (m.target.classList?.contains('verifiedCopy') && m.addedNodes.length) {
        play(
          m.target.querySelector('svg'),
          trajectory('pop').map((v) => ({ scale: String(0.55 + 0.45 * v) })),
          410,
        )
      }
      if (m.target === dialog && dialog.open && m.addedNodes.length) {
        const s = trajectory('soft')
        play(
          dialog,
          s.map((v, i) => ({
            opacity: soft(i / (s.length - 1)),
            transform: `translateY(${10 * (1 - v)}px) scale(${0.97 + 0.03 * v})`,
          })),
          335,
        )
      }
      if (m.target.id === 'products' && m.addedNodes.length) rise(document.querySelector('#boardResults'), 6)
      if (m.target.id === 'boardResults' && m.addedNodes.length) {
        const rails = m.target.querySelectorAll('.breakLine i')
        for (const rail of rails) {
          const key = rail.parentElement.parentElement.querySelector('small')?.textContent
          const w = parseFloat(rail.style.width)
          const prev = oldPositions.get('bar-' + key) ?? 0
          if (w && Number.isFinite(prev) && prev !== w)
            play(
              rail,
              trajectory('soft').map((v) => ({
                transformOrigin: 'left',
                transform: `scaleX(${(prev + (w - prev) * v) / w})`,
              })),
              470,
            )
          oldPositions.set('bar-' + key, w)
        }
      }
    }
  })
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['hidden'],
  })
  window.addEventListener('resize', gliders)
  document.fonts?.ready.then(gliders)
  pointerMotion()
}
