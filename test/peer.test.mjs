import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../src/index.js'

// DSH 0.3 rejects connection.admit() for plugins that did not declare the
// dependency; the web server already authenticates the route and passes the
// admitted Peer to the handler. These tests model that: admit() always throws.
function fixture(t) {
  let handler
  const dispose = []
  const ctx = {
    on() {},
    effect(fn) { const off = fn(); if (typeof off === 'function') dispose.push(off) },
    inject: (_, fn) => fn(ctx),
    systemPrompt: { context() {} },
    tools: { register() {} },
    connection: { admit() { throw new Error('cannot get property "connection.authentication" without inject') } },
    webServer: { register(x) { handler = x.handler } },
    llm: { listModels: async () => [] },
  }
  apply(ctx, { dataDir: ':memory:' })
  t.after(async () => { for (const off of dispose.reverse()) await off() })
  return (path, peer, header = '1') => new Promise(async resolve => {
    const result = {}
    await handler({ url: '/api/mneme' + path, method: 'GET', headers: { 'x-mneme': header } },
      { writeHead(code) { result.status = code }, end(text) { result.body = JSON.parse(text); resolve(result) } }, peer)
  })
}

test('route uses the Peer supplied by the web server (owner)', async t => {
  const get = fixture(t)
  assert.equal((await get('/status', { principal: { kind: 'owner' } })).status, 200)
  assert.equal((await get('/profiles', { principal: { kind: 'owner' } })).status, 200)
})

test('route refuses a non-owner Peer and a missing CSRF header', async t => {
  const get = fixture(t)
  assert.equal((await get('/status', { principal: { kind: 'share-viewer' } })).status, 403)
  assert.equal((await get('/status', { principal: { kind: 'owner' } }, '0')).status, 403)
})
