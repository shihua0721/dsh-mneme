import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { setImmediate as turn } from 'node:timers/promises'
import { apply, shouldBackfill } from '../src/index.js'
import { open, sensitive, source } from '../src/store.mjs'
import { createQueue } from '../src/queue.mjs'

// Only in-memory SQLite and synthetic host events. No external services.
function fixture(t, options = {}) {
  const events = new Map(), tools = new Map(), calls = [], dispose = []
  let handler, prompt
  const agent = { session: { id: 'sample' } }
  const ctx = {
    on: (name, fn) => events.set(name, fn),
    effect(fn) { const off = fn(); if (typeof off === 'function') dispose.push(off) },
    inject: (_, fn) => fn(ctx),
    systemPrompt: { context(x) { prompt = x.text } },
    tools: { register(x) { tools.set(x.name, x.execute) } },
    connection: { admit: req => ({ peer: { principal: { kind: req.role } } }) },
    webServer: { register(x) { handler = x.handler } },
    llm: {
      listModels: async () => [{ id: 'sample-model' }],
      async *stream({ provider, model }) {
        calls.push([provider, model])
        yield { type: 'text-delta', index: 0, text: JSON.stringify({ summary: '合成摘要。' }) }
        yield { type: 'finish', reason: { kind: 'stop' } }
      }
    }
  }
  apply(ctx, { ...options, dataDir: ':memory:' })
  t.after(async () => { for (const off of dispose.reverse()) await off() })
  async function request(path = '', body, role = 'owner', header = '1') {
    const result = {}
    await handler({ role, url: '/api/mneme' + path, method: body ? 'POST' : 'GET',
      headers: { 'x-mneme': header, 'content-type': 'application/json' },
      async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) }
    }, { writeHead(code) { result.status = code }, end(text) { result.body = JSON.parse(text) } })
    return result
  }
  function message(content, prefix = '') {
    events.get('session/event')(agent.session, { type: 'user/message',
      data: { source: { kind: 'user', rpcId: prefix + randomUUID() }, content } })
  }
  return { request, calls, message, prompt: () => prompt({ agent }),
    stop: () => events.get('agent/turn-stopping')({ agent }),
    run: (name, args) => tools.get(name)(args, { agent }) }
}
const item = { kind: '用户', topic: '图例', body: '图例置左', quote: '图例置左' }

test('拒绝原因：quote 与本人原话不逐字一致时说明具体原因', async t => {
  const f = fixture(t)
  f.message('图例置左，请记住')
  const r = await f.run('mneme_submit', { ...item, quote: '图例置右' })
  assert.match(r, /^未写入：quote与本人本轮原话不逐字一致/)
})

test('拒绝原因：body 过长时说明具体原因', async t => {
  const f = fixture(t)
  f.message(item.quote)
  const r = await f.run('mneme_submit', { ...item, body: '长'.repeat(451) })
  assert.match(r, /^未写入：body超过450字/)
})
