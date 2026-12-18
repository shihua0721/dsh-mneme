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
import { normalizeProviderOptions, streamArgs } from '../src/index.js'
import { setSensitiveMode } from '../src/store.mjs'

const item = { kind: '用户', topic: '图例', body: '图例置左', quote: '图例置左' }
const recall = { query: '图例' }

test('sensitiveMode：strict 拦住提到密钥这个词，relaxed 只拦带真实值的凭证', t => {
  t.after(() => setSensitiveMode('strict'))
  setSensitiveMode('strict')
  assert.equal(sensitive('推送前要扫密钥'), true)
  setSensitiveMode('relaxed')
  assert.equal(sensitive('推送前要扫密钥'), false)
  assert.equal(sensitive('联系 ' + ['demo', 'example.invalid'].join('@')), false)
  for (const v of ['密钥：Abc12345', 'password=abc12345', ['sk', '-', 'x'.repeat(12)].join(''),
    ['Bea', 'rer', ' ', 'a'.repeat(20)].join(''), '13812345678', '1234567890123456', ['-----BEGIN RSA', 'PRIVATE KEY-----'].join(' ')]) {
    assert.equal(sensitive(v), true, v)
  }
  assert.throws(() => setSensitiveMode('loose'), /sensitiveMode/)
})

test('evidenceMode：strict 不接受含引号的消息作证据，relaxed 接受', async t => {
  t.after(() => setSensitiveMode('strict'))
  const msg = '我喜欢“图例置左”这种写法'
  const strict = fixture(t)
  strict.message(msg)
  assert.match(await strict.run('mneme_submit', item), /未写入/)
  const relaxed = fixture(t, { evidenceMode: 'relaxed', sensitiveMode: 'relaxed' })
  relaxed.message(msg)
  assert.equal(JSON.parse(await relaxed.run('mneme_submit', item)).state, 'active')
})

test('evidenceMode：relaxed 仍拒绝代码块和过长消息', async t => {
  t.after(() => setSensitiveMode('strict'))
  const f = fixture(t, { evidenceMode: 'relaxed' })
  f.message('图例置左\n' + '```js\nx\n' + '```')
  assert.match(await f.run('mneme_submit', item), /未写入/)
  f.message('图例置左' + '长'.repeat(520))
  assert.match(await f.run('mneme_submit', item), /未写入/)
})

test('assistantAliases：别名也算在对助手说话，非法别名启动即报错', () => {
  const text = '小智太啰嗦了'
  assert.equal(shouldBackfill(text, undefined, '阿测'), false)
  assert.equal(shouldBackfill(text, undefined, ['阿测', '小智']), true)
  assert.throws(() => apply({}, { assistantAliases: ['a'.repeat(40)] }), /assistantAliases/)
  assert.throws(() => apply({}, { assistantAliases: 'x' }), /assistantAliases/)
})

test('providerOptions：只接受简单值，核心请求字段不可被覆盖', () => {
  assert.deepEqual(normalizeProviderOptions(), {})
  const ok = { sample: { reasoningEffort: 'low', retries: 2, fast: true } }
  assert.deepEqual(normalizeProviderOptions(ok), ok)
  for (const bad of [[], 'x', { sample: [] }, { sample: { model: 'x' } }, { sample: { messages: 'x' } },
    { sample: { nested: {} } }, JSON.parse('{"__proto__":{"a":1}}'), JSON.parse('{"sample":{"__proto__":1}}')]) {
    assert.throws(() => normalizeProviderOptions(bad), /providerOptions/)
  }
  const args = streamArgs({ model: 'evil', reasoningEffort: 'low' }, { model: 'ok' })
  assert.equal(args.model, 'ok')
  assert.equal(args.reasoningEffort, 'low')
})

test('trustAllImSessions：默认拒绝 IM，开启后放行，排除名单仍优先', async t => {
  const closed = fixture(t)
  closed.message(item.quote, 'discord-')
  assert.match(await closed.run('mneme_recall', recall), /不开放/)
  const open = fixture(t, { trustAllImSessions: true })
  open.message(item.quote, 'discord-')
  assert.doesNotMatch(await open.run('mneme_recall', recall), /不开放/)
  const blocked = fixture(t, { trustAllImSessions: true, excludedSessions: ['sample:discord'] })
  blocked.message(item.quote, 'discord-')
  assert.match(await blocked.run('mneme_recall', recall), /不开放/)
})

test('选项校验：非法取值在启动时报错', () => {
  assert.throws(() => apply({}, { evidenceMode: 'loose' }), /evidenceMode/)
  assert.throws(() => apply({}, { sensitiveMode: 'loose' }), /sensitiveMode/)
  assert.throws(() => apply({}, { providerOptions: [] }), /providerOptions/)
  assert.throws(() => apply({}, { autoRecall: 'yes' }), /autoRecall/)
})
