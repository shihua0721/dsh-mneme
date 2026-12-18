// Synthetic test fixture with fictional persona ("林墨" & assistant "小砚").
// Never contains real user memories or real credentials.
import { randomUUID } from 'node:crypto'
import { apply } from '../../src/index.js'

export const BASE_NOW = Date.UTC(2026, 11, 18, 8, 0, 0) // 2026-12-18T08:00:00Z
export const DAY = 86400000

export const syntheticNotes = [
  // 用户类
  { kind: '用户', topic: '职业身份', body: '林墨是星港的植物插画师，主要画蕨类图谱。', src: 'syn:1', ts: BASE_NOW - 30 * DAY, origin: '会话主判' },
  { kind: '用户', topic: '饮品偏好', body: '林墨平时喜欢喝桂花乌龙茶，不加糖。', src: 'syn:2', ts: BASE_NOW - 20 * DAY, origin: '会话主判' },
  // 近似重复组 1（同 kind + 同 topic）
  { kind: '用户', topic: '绘图工具', body: '林墨日常用细头针管笔勾线，偏好0.3毫米笔尖。', src: 'syn:3a', ts: BASE_NOW - 15 * DAY, origin: '历史重放' },
  { kind: '用户', topic: '绘图工具', body: '林墨平时常用细头针管笔勾线，最爱0.3毫米笔尖。', src: 'syn:3b', ts: BASE_NOW - 5 * DAY, origin: '会话主判' },
  // 近似重复组 2（同 kind + 不同 topic，但正文 bigram 相似度 >= 0.6）
  { kind: '经验', topic: '颜料防干', body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。', src: 'syn:4a', ts: BASE_NOW - 18 * DAY, origin: '历史重放' },
  { kind: '经验', topic: '水彩保存', body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。', src: 'syn:4b', ts: BASE_NOW - 4 * DAY, origin: '会话主判' },
  // 近似重复组 3（关系类，同 topic 三条重复）
  { kind: '关系', topic: '称呼约定', body: '林墨叫助手小砚，约定回复保持简洁温和。', src: 'syn:5a', ts: BASE_NOW - 25 * DAY, origin: '历史重放' },
  { kind: '关系', topic: '称呼约定', body: '林墨称呼助手为小砚，平时用简洁温和的口吻聊天。', src: 'syn:5b', ts: BASE_NOW - 12 * DAY, origin: '历史重放' },
  { kind: '关系', topic: '称呼约定', body: '林墨习惯叫助手小砚，希望回复简短温和不啰嗦。', src: 'syn:5c', ts: BASE_NOW - 2 * DAY, origin: '会话主判' },
  // 助手类
  { kind: '助手', topic: '表达节奏', body: '林墨希望小砚先给结论再展开细节，避免长段铺垫。', src: 'syn:6', ts: BASE_NOW - 10 * DAY, origin: '会话主判' },
  // 近期类：未过期、含已过日期的计划（待核对）
  { kind: '近期', topic: '画展计划', body: '林墨计划2026-12-10去星港植物馆看冬季标本展。', src: 'syn:7', ts: BASE_NOW - 10 * DAY, origin: '会话主判' },
  // 近期类：未过期、含未来日期的计划（不应标待核对）
  { kind: '近期', topic: '新书签售', body: '林墨打算2026-12-25参加蕨类图谱新书签售会。', src: 'syn:8', ts: BASE_NOW - 2 * DAY, origin: '会话主判' },
  // 近期类：已自然过期（写入于 20 天前，14 天有效期，已过期 6 天）
  { kind: '近期', topic: '画材采购', body: '林墨准备去城南画材市场补一批冷压水彩纸。', src: 'syn:9', ts: BASE_NOW - 20 * DAY, origin: '会话主判' },
  // 关系类：起源话题（用于目录与自动召回）
  { kind: '关系', topic: '小砚起源', body: '小砚这个名字来自林墨书桌上的那方青石旧砚台。', src: 'syn:10', ts: BASE_NOW - 28 * DAY, origin: '会话主判' },
]

export const sensitiveNegativeCase = {
  kind: '用户',
  topic: '接口配置',
  body: '我的凭证是 ' + ['sk', '-', 'abcd1234efgh5678'].join(''),
  src: 'syn:neg',
  ts: BASE_NOW - DAY,
  origin: '会话主判'
}

export function createHostFixture(t, options = {}) {
  const events = new Map(), tools = new Map(), calls = [], dispose = [], contexts = []
  let handler
  const agent = { session: { id: 'syn-session' } }
  const ctx = {
    on: (name, fn) => {
      if (!events.has(name)) events.set(name, [])
      events.get(name).push(fn)
    },
    effect(fn) { const off = fn(); if (typeof off === 'function') dispose.push(off) },
    inject: (_, fn) => fn(ctx),
    systemPrompt: {
      context(x) { contexts.push(x) }
    },
    tools: { register(x) { tools.set(x.name, x) } },
    connection: { admit: req => ({ peer: { principal: { kind: req.role } } }) },
    webServer: { register(x) { handler = x.handler } },
    llm: {
      listModels: async () => [{ id: 'syn-model' }],
      async *stream({ provider, model }) {
        calls.push([provider, model])
        yield { type: 'text-delta', index: 0, text: JSON.stringify({ summary: '合成摘要。' }) }
        yield { type: 'finish', reason: { kind: 'stop' } }
      }
    }
  }
  apply(ctx, { assistantName: '小砚', ...options, dataDir: ':memory:' })
  t.after(async () => { for (const off of dispose.reverse()) await off() })

  function emit(name, ...args) {
    for (const fn of events.get(name) || []) fn(...args)
  }
  async function request(path = '', body, role = 'owner', header = '1') {
    const result = {}
    await handler({
      role, url: '/api/mneme' + path, method: body ? 'POST' : 'GET',
      headers: { 'x-mneme': header, 'content-type': 'application/json' },
      async *[Symbol.asyncIterator]() { yield Buffer.from(JSON.stringify(body)) }
    }, { writeHead(code) { result.status = code }, end(text) { result.body = JSON.parse(text) } })
    return result
  }
  function message(content, prefix = '', time = Date.now()) {
    emit('session/event', agent.session, {
      type: 'user/message',
      time,
      data: { source: { kind: 'user', rpcId: prefix + randomUUID() }, content }
    })
  }
  function prompt(name = 'mneme:current') {
    const entry = contexts.find(c => c.name === name)
    return entry ? entry.text({ agent }) : ''
  }
  async function preStep(step = 1, baseMessages = []) {
    const handlers = events.get('agent/pre-step') || []
    let idx = 0
    const next = async () => {
      if (idx < handlers.length) {
        const fn = handlers[idx++]
        return await fn({ agent, step, turn: 1, messages: baseMessages, signal: new AbortController().signal }, next)
      }
      return { kind: 'enter', messages: baseMessages }
    }
    return await next()
  }
  return {
    agent, contexts, tools, calls, request, message, prompt, preStep,
    stop: () => emit('agent/turn-stopping', { agent }),
    run: (name, args) => tools.get(name).execute(args, { agent })
  }
}
