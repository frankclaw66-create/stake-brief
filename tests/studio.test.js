import { test } from 'node:test'
import assert from 'node:assert/strict'
import { JSDOM } from 'jsdom'
import { createSpring, SPRING_PRESETS } from '../public/d3motion-core.js'
import { setupMotion, enterPage } from '../public/interactions.js'

test('D3 springs converge at different frame rates without sharing preset changes', () => {
  const before = structuredClone(SPRING_PRESETS)
  for (const fps of [30, 60, 120]) {
    const spring = createSpring(0, 'follow')
    spring.setTarget(120)
    for (let i = 0; i < fps; i++) spring.step(1 / fps)
    assert.ok(Math.abs(spring.value - 120) < 0.001)
    spring.setTarget(0, 'settle')
    for (let i = 0; i < 2 * fps; i++) spring.step(1 / fps)
    assert.ok(spring.isSettled())
  }
  assert.deepEqual(SPRING_PRESETS, before)
})
test('reduced motion suppresses entrances, panel animations and active-tab travel', async (t) => {
  const { window } = new JSDOM(
    '<nav id="nav"><a class="active">Explore</a></nav><main id="main"><div class="discovery"></div></main><dialog id="dialog" open></dialog>',
  )
  const document = window.document
  const preference = { matches: true, addEventListener() {} }
  let played = 0
  window.matchMedia = () => preference
  window.Element.prototype.animate = () => {
    played++
    return { cancel() {} }
  }
  const env = { document, window, MutationObserver: window.MutationObserver }
  for (const [key, value] of Object.entries(env)) {
    globalThis[key] = value
    t.after(() => delete globalThis[key])
  }
  t.after(() => window.close())
  setupMotion()
  enterPage()
  document.querySelector('dialog').textContent = 'Test'
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(played, 0)
  preference.matches = false
  enterPage()
  assert.equal(played, 1)
})
