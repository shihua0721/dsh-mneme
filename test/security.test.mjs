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
const recall = { query: '图例' }

test('访问边界：未授权 IM、敏感整轮、已结束轮均不能访问记忆', async t => {
  const f = fixture(t)
  for (const prefix of ['discord-', 'qq-']) {
    f.message(item.quote, prefix)
    assert.equal(f.prompt(), '')
    assert.match(await f.run('mneme_recall', recall), /不开放/)
  }
  f.message('示例密码字段；图例置左')
  assert.match(await f.run('mneme_submit', item), /不开放/)
  f.message(item.quote)
  assert.match(await f.run('mneme_submit', { ...item, correct: true }), /未写入/)
  assert.equal(JSON.parse(await f.run('mneme_submit', item)).state, 'active')
  f.stop()
  assert.match(await f.run('mneme_recall', recall), /不开放/)
})

test('纠错权限：需要本轮回查和对应意图，否定句不能撤销', async t => {
  const f = fixture(t, { trustedImSessions: ['discord:sample'] })
  f.message(item.quote, 'discord-')
  const { id } = JSON.parse(await f.run('mneme_submit', item))
  const revoke = { id, body: '', quote: '撤销图例' }
  f.message('不要撤销图例')
  assert.equal(JSON.parse(await f.run('mneme_recall', recall)).results[0].id, id)
  assert.match(await f.run('mneme_correct', revoke), /未写入/)
  f.message(revoke.quote)
  assert.match(await f.run('mneme_correct', revoke), /未写入/)
  await f.run('mneme_recall', recall)
  assert.equal(JSON.parse(await f.run('mneme_correct', revoke)).revoked, id)
  assert.deepEqual(JSON.parse(await f.run('mneme_recall', recall)).results, [])
})

test('后台：默认不调用，只有 owner 明确选定许可模型后才运行，关闭后停止', async t => {
  const f = fixture(t, { providers: ['example'] })
  const config = { provider: 'example', model: 'sample-model', enabled: true, review: 'off', budget: 1200 }
  assert.equal((await f.request('', config, 'guest')).status, 403)
  assert.equal((await f.request('', config, 'owner', '')).status, 403)
  assert.equal((await f.request('', { ...config, provider: 'other' })).status, 400)
  assert.equal((await f.request('', { ...config, model: 'other' })).status, 400)
  assert.equal((await f.request('/status')).body.config.enabled, false)
  f.message(item.quote)
  await f.run('mneme_submit', item)
  f.stop()
  await turn()
  assert.deepEqual(f.calls, [])
  assert.equal((await f.request('', config)).status, 200)
  for (let n = 0; n < 12; n++) await turn()
  assert.deepEqual(f.calls, [['example', 'sample-model']])
  assert.equal((await f.request('', { ...config, enabled: false })).status, 200)
  f.message('记住以后使用圆形图案')
  f.stop()
  await turn()
  assert.equal(f.calls.length, 1)
  assert.equal((await f.request('/status')).body.stats.pending, 0)
})

test('补记和工具均拒绝长文、引文、链接和代码，保留独立请求', async t => {
  const f = fixture(t)
  const text = '请记住图例置左'
  assert.ok(shouldBackfill(text))
  assert.ok(shouldBackfill('今天有空。帮我记住图例置左'))
  for (const pasted of [text + '文'.repeat(500), '三方引用：'+text, '> '+text,
    '邮件：'+text, '“'+text+'”', '代码块：'+text, '\x60\x60\x60'+text+'\x60\x60\x60',
    'https://example.invalid/。'+text, '这段文字让人记住图例置左']) {
    assert.equal(shouldBackfill(pasted), false)
    f.message(pasted)
    assert.match(await f.run('mneme_submit', item), /未写入/)
  }
})

test('过滤短敏感格式；明确非 owner 的消息不能通过来源检查', () => {
  const sample = 'x'.repeat(8)
  for (const value of ['ghp_' + sample, 'github_pat_' + sample, 'xoxb-' + sample,
    'AKIA' + sample.repeat(2), 'AIza' + sample.repeat(4), ['eyJx','eyJy','z'].join('.'),
    ['demo','example.invalid'].join('@'), [192,0,2,1].join('.')]) assert.ok(sensitive(value))
  assert.equal(sensitive('普通图例。'), false)
  const data = { content: '图例', source: { kind: 'user', rpcId: randomUUID(), principal: { kind: 'guest' } } }
  assert.equal(source({ id:'demo' }, { type:'user/message', data }), undefined)
  data.source.principal.kind = 'owner'
  assert.equal(source({ id:'demo' }, { type:'user/message', data }).channel, 'web')
})

test('重试耗尽后移除载荷、保留去重键，不冒充成功', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  const { db } = open(':memory:')
  let calls = 0
  const q = createQueue(db, async () => { calls++; throw Error('synthetic') }, { maxAttempts: 2 })
  t.after(async () => { await q.close(); db.close() })
  q.add('semantic', 'demo', {})
  await q.kick()
  t.mock.timers.tick(300000)
  await q.kick()
  t.mock.timers.tick(86400000)
  await q.kick()
  assert.equal(calls, 2)
  assert.equal(q.stats().exhausted, 1)
  assert.equal(q.stats().done, 0)
  assert.equal(db.prepare('SELECT payload FROM mneme_queue').get().payload, null)
  assert.equal(q.add('semantic', 'demo', {}), false)
})

test('调用计数跨队列实例保留，达到上限不算失败，UTC 次日恢复', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  const { db } = open(':memory:')
  let calls = 0
  const make = () => createQueue(db, async () => { q.reserveCall(); calls++ }, { dailyLimit: 1 })
  let q = make()
  t.after(async () => { await q.close(); db.close() })
  q.add('review', 'a', {})
  await q.kick()
  await q.close()
  q = make()
  q.add('review', 'b', {})
  await q.kick()
  assert.equal(calls, 1)
  assert.equal(q.stats().pending, 1)
  assert.equal(q.stats().failed, 0)
  assert.equal(q.stats().dailyCalls, 1)
  t.mock.timers.tick(86400000 - 1000)
  await q.kick()
  assert.equal(calls, 2)
  assert.equal(q.stats().done, 2)
})
