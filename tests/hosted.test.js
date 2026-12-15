import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createServer } from 'node:http'
test('hosted routing constrains origins, request sizes, worker access and file access', async (t) => {
  process.env.VERCEL = '1'
  const { default: router } = await import('../api/router.js')
  const server = createServer(router)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const host = '127.0.0.1:' + server.address().port
  const call = async (route, body, origin = 'https://' + host) => {
    const res = await fetch(
      'http://' + host + route,
      body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body }
        : undefined,
    )
    assert.equal(res.headers.get('cache-control'), 'no-store')
    return res.status
  }
  assert.equal(await call('/api/router?route=alerts/key'), 404)
  assert.equal(await call('/api/router?route=scan', '{}', 'https://example.com'), 403)
  assert.equal(await call('/api/scan', '{}'), 400)
  assert.equal(await call('/api/inspect', JSON.stringify({ address: 'z'.repeat(44) })), 400)
  assert.equal(await call('/api/router?route=inspect', '{}', 'https://example.com'), 403)
  assert.equal(await call('/api/router?route=holding/msol', '{}'), 400)
  assert.equal(await call('/api/position', 'a'.repeat(161)), 413)
  assert.equal(await call('/.env'), 404)
  assert.equal(await call('/api/unknown'), 404)
})
