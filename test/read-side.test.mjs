import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as turn } from 'node:timers/promises'
import { open, similarity, isDuplicate, detectPendingCheck, findSimilarPairsIndexed } from '../src/store.mjs'
import { createProfiles } from '../src/profiles.mjs'
import { matchAutoRecallTopic, buildAutoRecallSnippet } from '../src/index.js'
import { BASE_NOW, DAY, syntheticNotes, sensitiveNegativeCase, createHostFixture } from './fixtures/synthetic.mjs'

function freshStore(t) {
  const s = open(':memory:')
  t.after(() => s.db.close())
  return s
}

test('T1 召回可观测：命中时返回 results 与完整 meta', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  for (const n of syntheticNotes) s.put(n)
  const res = s.recall('桂花乌龙茶')
  assert.equal(res.results.length, 1)
  assert.equal(res.results[0].topic, '饮品偏好')
  assert.ok(Array.isArray(res.meta.terms) && res.meta.terms.includes('桂花'))
  assert.equal(res.meta.activeTotal, s.all().length)
  assert.equal(res.meta.matched, 1)
  assert.equal(res.meta.folded, 0)
  assert.equal(res.message, undefined)
})

test('T1 召回可观测：未命中时返回明确文案而非空数组', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t)
  f.message('林墨喜欢喝桂花乌龙茶')
  await f.run('mneme_submit', { kind: '用户', topic: '饮品偏好', body: '林墨喜欢喝桂花乌龙茶', quote: '林墨喜欢喝桂花乌龙茶' })
  const out = JSON.parse(await f.run('mneme_recall', { query: '火箭发射计划' }))
  assert.deepEqual(out.results, [])
  assert.equal(out.message, '未命中（库内可检索 1 条，已搜 topic/body）')
  assert.equal(out.meta.activeTotal, 1)
  assert.equal(out.meta.matched, 0)
  assert.equal(out.meta.folded, 0)
  assert.ok(out.meta.terms.length > 0)
})

test('T1 召回可观测：部分命中时返回正确 matched 与结果条目字段兼容', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t)
  f.message('林墨是星港的植物插画师，平时喜欢喝桂花乌龙茶')
  await f.run('mneme_submit', { kind: '用户', topic: '职业身份', body: '林墨是星港的植物插画师', quote: '林墨是星港的植物插画师' })
  await f.run('mneme_submit', { kind: '用户', topic: '饮品偏好', body: '平时喜欢喝桂花乌龙茶', quote: '平时喜欢喝桂花乌龙茶' })
  const out = JSON.parse(await f.run('mneme_recall', { query: '植物插画与烘焙' }))
  assert.equal(out.results.length, 1)
  assert.equal(out.meta.activeTotal, 2)
  assert.equal(out.meta.matched, 1)
  for (const field of ['id', 'kind', 'topic', 'body', 'ts', 'expires', 'quote']) {
    assert.ok(Object.hasOwn(out.results[0], field), `missing field ${field}`)
  }
})

test('夹具负例：含敏感格式的条目仍被校验拦截', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  assert.throws(() => s.put(sensitiveNegativeCase), /敏感/)
})

test('T2 召回去重：独立相似度函数与重复判定', () => {
  assert.equal(similarity('水彩颜料盖湿棉片防干裂', '水彩颜料盖湿棉片防干裂'), 1)
  assert.ok(similarity(
    '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。',
    '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。'
  ) >= 0.6)
  assert.ok(similarity('桂花乌龙茶不加糖', '星港植物馆看标本展') < 0.2)
  assert.equal(isDuplicate(
    { kind: '用户', topic: '绘图工具', body: 'A' },
    { kind: '经验', topic: '绘图工具', body: 'A' }
  ), false)
})

test('T2 召回去重：3 组近似重复各折叠为 1 条代表且不改库', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  const ids = new Map()
  for (const n of syntheticNotes) ids.set(n.src, s.put(n))
  const beforeCount = s.db.prepare('SELECT count(*) c FROM notes').get().c

  // 组 1：同 kind + 同 topic（绘图工具，2 条）
  const r1 = s.recall('细头针管笔')
  assert.equal(r1.results.length, 1)
  assert.equal(r1.results[0].id, ids.get('syn:3b'))
  assert.equal(r1.results[0].similar, '另有 1 条相似')
  assert.deepEqual(r1.results[0].foldedIds, [ids.get('syn:3a')])
  assert.equal(r1.meta.folded, 1)

  // 组 2：同 kind + 不同 topic，正文相似度 >= 0.6（水彩颜料，2 条）
  const r2 = s.recall('水彩颜料湿棉片')
  assert.equal(r2.results.length, 1)
  assert.equal(r2.results[0].id, ids.get('syn:4b'))
  assert.equal(r2.results[0].similar, '另有 1 条相似')
  assert.deepEqual(r2.results[0].foldedIds, [ids.get('syn:4a')])
  assert.equal(r2.meta.folded, 1)

  // 组 3：关系类同 topic 3 条重复（称呼约定）
  const r3 = s.recall('称呼约定小砚')
  assert.equal(r3.results.length, 1)
  assert.equal(r3.results[0].id, ids.get('syn:5c'))
  assert.equal(r3.results[0].similar, '另有 2 条相似')
  assert.deepEqual(r3.results[0].foldedIds, [ids.get('syn:5b'), ids.get('syn:5a')])
  assert.equal(r3.meta.folded, 2)

  // 折叠只发生在展示层，不改库
  assert.equal(s.db.prepare('SELECT count(*) c FROM notes').get().c, beforeCount)
})

test('T2 召回去重：被折叠的 id 加入 e.recalled，本轮仍可直接 mneme_correct', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t)
  f.message('林墨日常用细头针管笔勾线，偏好0.3毫米笔尖。', '', BASE_NOW - 10 * 86400000)
  const a = JSON.parse(await f.run('mneme_submit', {
    kind: '用户', topic: '绘图工具', body: '林墨日常用细头针管笔勾线，偏好0.3毫米笔尖。',
    quote: '林墨日常用细头针管笔勾线，偏好0.3毫米笔尖。'
  }))
  f.message('林墨平时常用细头针管笔勾线，最爱0.3毫米笔尖。', '', BASE_NOW - 2 * 86400000)
  const b = JSON.parse(await f.run('mneme_submit', {
    kind: '用户', topic: '画笔偏好', body: '林墨平时常用细头针管笔勾线，最爱0.3毫米笔尖。',
    quote: '林墨平时常用细头针管笔勾线，最爱0.3毫米笔尖。'
  }))
  assert.equal(a.state, 'active')
  assert.equal(b.state, 'active')

  f.message('纠正一下，细头针管笔改成0.5毫米笔尖')
  const recalled = JSON.parse(await f.run('mneme_recall', { query: '细头针管笔' }))
  assert.equal(recalled.results.length, 1)
  assert.equal(recalled.results[0].id, b.id)
  assert.deepEqual(recalled.results[0].foldedIds, [a.id])

  // 直接对被折叠的旧条目 id 调用 mneme_correct，前置检查应通过
  const corrected = JSON.parse(await f.run('mneme_correct', {
    id: a.id, body: '林墨日常用细头针管笔勾线，改成0.5毫米笔尖。', quote: '纠正一下，细头针管笔改成0.5毫米笔尖'
  }))
  assert.equal(corrected.revoked, a.id)
  assert.ok(corrected.replacement)
})

test('T3 时间感：detectPendingCheck 覆盖三种日期格式与意图词边界', () => {
  const ts = BASE_NOW - 10 * DAY
  assert.equal(detectPendingCheck('林墨计划2026-12-10去植物馆', BASE_NOW, ts), true)
  assert.equal(detectPendingCheck('林墨打算2026年12月12日整理画册', BASE_NOW, ts), true)
  assert.equal(detectPendingCheck('林墨准备12月15日提交样稿', BASE_NOW, ts), true)
  // 未来日期不触发
  assert.equal(detectPendingCheck('林墨打算2026-12-25参加签售会', BASE_NOW, ts), false)
  // 过去日期但无意图词不触发
  assert.equal(detectPendingCheck('林墨2026-12-10去了星港植物馆', BASE_NOW, ts), false)
  // 无日期不触发
  assert.equal(detectPendingCheck('林墨计划去星港植物馆', BASE_NOW, ts), false)
})

test('T3 时间感：过期降级提示、include_history 查询与 ageDays/expiredDays 字段', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  for (const n of syntheticNotes) s.put(n)

  // 默认召回不返回已过期的画材采购，但 meta.historyHint 提示有 1 条降级记录
  const def = s.recall('城南画材市场', { now: BASE_NOW })
  assert.deepEqual(def.results, [])
  assert.equal(def.meta.historyHint, '另有1条已降级的相关记录，可用include_history查')
  assert.equal(s.search('城南画材市场', 5, { now: BASE_NOW }).length, 0)

  // includeExpired: true 返回过期条目并附 ageDays / expiredDays / history
  const hist = s.recall('城南画材市场', { includeExpired: true, now: BASE_NOW })
  assert.equal(hist.results.length, 1)
  assert.equal(hist.results[0].topic, '画材采购')
  assert.equal(hist.results[0].history, true)
  assert.equal(hist.results[0].ageDays, 20)
  assert.equal(hist.results[0].expiredDays, 6)
  assert.equal(hist.meta.historyHint, undefined)
  assert.equal(s.search('城南画材市场', 5, { includeExpired: true, now: BASE_NOW }).length, 1)

  // 工具层 include_history='true'
  const f = createHostFixture(t)
  f.message('林墨准备去城南画材市场补一批冷压水彩纸。', '', BASE_NOW - 20 * DAY)
  await f.run('mneme_submit', {
    kind: '近期', topic: '画材采购',
    body: '林墨准备去城南画材市场补一批冷压水彩纸。',
    quote: '林墨准备去城南画材市场补一批冷压水彩纸。'
  })
  f.message('查一下冷压水彩纸', '', BASE_NOW)
  const rDefault = JSON.parse(await f.run('mneme_recall', { query: '冷压水彩纸' }))
  assert.equal(rDefault.results.length, 0)
  assert.equal(rDefault.meta.historyHint, '另有1条已降级的相关记录，可用include_history查')
  const rHist = JSON.parse(await f.run('mneme_recall', { query: '冷压水彩纸', include_history: 'true' }))
  assert.equal(rHist.results.length, 1)
  assert.equal(rHist.results[0].history, true)
  assert.equal(rHist.results[0].expiredDays, 6)
})

test('T3 时间感：pendingCheck 标注不改写原文，且排序按普通 > pendingCheck > 过期降权', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  const idActive = s.put({
    kind: '用户', topic: '星港常去', body: '林墨常去星港植物馆写生。',
    src: 'rank:1', ts: BASE_NOW - 12 * DAY, origin: '会话主判'
  })
  const idPending = s.put({
    kind: '近期', topic: '星港看展', body: '林墨计划2026-12-10去星港植物馆看展。',
    src: 'rank:2', ts: BASE_NOW - 5 * DAY, origin: '会话主判'
  })
  const idExpired = s.put({
    kind: '近期', topic: '星港旧展', body: '林墨在星港植物馆买了目录册。',
    src: 'rank:3', ts: BASE_NOW - 16 * DAY, origin: '会话主判'
  })
  const res = s.recall('星港植物馆', { includeExpired: true, now: BASE_NOW })
  assert.deepEqual(res.results.map(r => r.id), [idActive, idPending, idExpired])
  assert.equal(res.results[0].pendingCheck, undefined)
  assert.equal(res.results[1].pendingCheck, true)
  assert.equal(res.results[1].note, '可能已发生，待核对')
  assert.equal(res.results[2].history, true)
  // 原文未被改写
  const stored = s.db.prepare('SELECT body FROM notes WHERE id=?').get(idPending)
  assert.equal(stored.body, '林墨计划2026-12-10去星港植物馆看展。')
})

test('T3 回归：tool() 扩展可选参数后，其余工具严格校验不变', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t)
  f.message('林墨喜欢喝桂花乌龙茶')
  // 多余键被拒
  assert.match(await f.run('mneme_submit', {
    kind: '用户', topic: '饮品', body: '林墨喜欢喝桂花乌龙茶', quote: '林墨喜欢喝桂花乌龙茶', extra: '1'
  }), /未写入：参数缺失、多余或类型不对/)
  // 缺失键被拒
  assert.match(await f.run('mneme_submit', {
    kind: '用户', topic: '饮品', body: '林墨喜欢喝桂花乌龙茶'
  }), /未写入：参数缺失、多余或类型不对/)
  // recall 多余键被拒
  assert.match(await f.run('mneme_recall', { query: '饮品', extra: '1' }), /未写入：参数缺失、多余或类型不对/)
  // recall 非法 include_history 被拒
  assert.match(await f.run('mneme_recall', { query: '饮品', include_history: 'yes' }), /未写入：include_history须为true或false/)
})

test('T4 记忆目录：确定性生成、字节预算 <= 200、不调用 LLM 且多次逐字节一致', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  for (const n of syntheticNotes) s.put(n)
  let llmCalls = 0
  const profiles = createProfiles({
    s,
    route: () => ({ provider: 'syn', model: 'm' }),
    queue: { add() {} },
    ask: async () => { llmCalls++; return { summary: '' } },
    assistantName: '小砚'
  })
  const c1 = profiles.catalog()
  const c2 = profiles.catalog()
  assert.equal(llmCalls, 0)
  assert.equal(c1.text, c2.text)
  assert.equal(c1.hash, c2.hash)
  assert.ok(Buffer.byteLength(c1.text) <= 200)
  assert.ok(c1.text.includes('小砚起源'))
  assert.ok(c1.text.includes('绘图工具'))

  const snap1 = profiles.snapshot('任意提问A', 1800, false)
  const snap2 = profiles.snapshot('完全不同的提问B', 1800, false)
  assert.equal(snap1, snap2)
  assert.ok(snap1.endsWith('\n目录 ' + c1.text))
  assert.ok(Buffer.byteLength(snap1) <= 1800)
})

test('T4 记忆目录：稳定性缓存与其他段预算输出不变回归', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  for (const n of syntheticNotes) s.put(n)
  const profiles = createProfiles({
    s,
    route: () => ({ provider: 'syn', model: 'm' }),
    queue: { add() {} },
    ask: async () => ({ summary: '' }),
    assistantName: '小砚'
  })
  // 预置已编译画像，验证目录不改变其他 5 段输出与预算
  const inputs = profiles.read()
  assert.deepEqual(inputs.map(x => [x.kind, x.budget]), [
    ['用户', 325], ['关系', 215], ['助手', 225], ['经验', 125], ['近期', 210]
  ])
  const beforeCat = profiles.catalog().text
  // 写入一条与已有高频 topic 同名且更旧的条目：topic 排序集合未变，目录逐字节不变
  s.put({
    kind: '用户', topic: '绘图工具', body: '林墨早期也曾用过0.2毫米针管笔。',
    src: 'syn:extra-old', ts: BASE_NOW - 40 * DAY, origin: '历史重放'
  })
  assert.equal(profiles.catalog().text, beforeCat)
  // 写入一条带很多占位主题直到目录满 200 字节后再加更旧的低频主题：目录文本不变
  for (let i = 0; i < 25; i++) {
    s.put({
      kind: '用户', topic: `填充主题${String(i).padStart(2, '0')}`,
      body: `林墨的合成测试条目编号${i}。`, src: `syn:fill:${i}`, ts: BASE_NOW - (i + 1) * DAY, origin: '会话主判'
    })
  }
  const fullCat = profiles.catalog()
  assert.ok(fullCat.bytes <= 200)
  s.put({
    kind: '用户', topic: '极低频旧主题', body: '很久以前的一条低频记录。',
    src: 'syn:very-old', ts: BASE_NOW - 200 * DAY, origin: '历史重放'
  })
  assert.equal(profiles.catalog().text, fullCat.text)
})

test('T5 自动召回：触发词表覆盖四类话题，命中与不命中各 >= 5 条', () => {
  const hits = [
    ['你记得我的职业是什么吗', '身份'],
    ['小砚这个名字的起源是什么', '起源'],
    ['我们约好怎么称呼来着', '关系'],
    ['我平时喜欢喝什么茶', '偏好'],
    ['关于我的背景你还记得多少', '身份'],
    ['按我习惯来排版就行', '偏好'],
  ]
  for (const [text, expected] of hits) {
    assert.equal(matchAutoRecallTopic(text), expected, text)
  }
  const misses = [
    '帮我把这段 JSON 格式化一下',
    '今天下午两点提醒我开会',
    'SQLite 的 WAL 模式有什么特点',
    '把 test 目录下的单测跑一遍',
    '这个报错信息里缺少分号',
    '写一个二分查找示例函数',
  ]
  for (const text of misses) {
    assert.equal(matchAutoRecallTopic(text), null, text)
  }
})

test('T5 自动召回：字节上限 <= 340、最多 3 条、排除过期条目', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  for (const n of syntheticNotes) s.put(n)
  // 添加多条较长条目验证 <= 3 条且 <= 340 字节
  for (let i = 0; i < 5; i++) {
    s.put({
      kind: '用户', topic: `饮品细则${i}`,
      body: `林墨平时喝乌龙茶时特别在意水温与浸泡时长，第${i}条偏好说明用于验证自动召回的字节上限截断逻辑。`,
      src: `syn:tea:${i}`, ts: BASE_NOW - (i + 1) * DAY, origin: '会话主判'
    })
  }
  const snippet = buildAutoRecallSnippet(s, '我平时喜欢喝乌龙茶', 340, 3)
  assert.ok(snippet)
  assert.ok(snippet.ids.length >= 1 && snippet.ids.length <= 3)
  assert.ok(snippet.bytes <= 340)
  assert.equal(Buffer.byteLength(snippet.text), snippet.bytes)

  // 仅匹配过期条目时，自动召回返回 null（不召回历史条目，不带 historyHint）
  assert.equal(buildAutoRecallSnippet(s, '我平时在城南画材市场买什么', 340, 3), null)
})

test('T5 自动召回：默认关闭零注入，开启后走 agent/pre-step 且不影响常驻段 mneme:current', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  // 1. 默认关闭：零注入
  const off = createHostFixture(t)
  off.message('小砚这个名字来自林墨书桌上的那方青石旧砚台。')
  await off.run('mneme_submit', {
    kind: '关系', topic: '小砚起源',
    body: '小砚这个名字来自林墨书桌上的那方青石旧砚台。',
    quote: '小砚这个名字来自林墨书桌上的那方青石旧砚台。'
  })
  off.message('小砚的名字起源是什么？')
  const dOff = await off.preStep(1, [])
  assert.equal(dOff.messages.length, 0)

  // 2. 开启后：命中话题注入独立 mneme-recall 消息，常驻段不变，step=2 不重复注入
  const on = createHostFixture(t, { autoRecall: true })
  on.message('小砚这个名字来自林墨书桌上的那方青石旧砚台。')
  await on.run('mneme_submit', {
    kind: '关系', topic: '小砚起源',
    body: '小砚这个名字来自林墨书桌上的那方青石旧砚台。',
    quote: '小砚这个名字来自林墨书桌上的那方青石旧砚台。'
  })
  const basePromptBefore = on.prompt('mneme:current')
  on.message('小砚这个名字的起源是什么？')
  const basePromptAfter = on.prompt('mneme:current')
  assert.equal(basePromptAfter, basePromptBefore)

  const d1 = await on.preStep(1, [])
  assert.equal(d1.messages.length, 1)
  assert.equal(d1.messages[0].source.kind, 'mneme-recall')
  assert.ok(d1.messages[0].content[0].text.includes('青石旧砚台'))
  assert.ok(Buffer.byteLength(d1.messages[0].source.sections[0].text) <= 340)

  // 同轮 step=2 不重复注入
  const d2 = await on.preStep(2, [])
  assert.equal(d2.messages.length, 0)

  // 未命中触发词时不注入
  on.message('帮我检查这段代码的语法错误')
  const dMiss = await on.preStep(1, [])
  assert.equal(dMiss.messages.length, 0)
})

test('T6 整理建议：确定性产出 3 组 merge 建议，幂等且 notes 表逐行不变', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  const ids = new Map()
  for (const n of syntheticNotes) ids.set(n.src, s.put(n))

  const beforeNotes = s.db.prepare('SELECT * FROM notes ORDER BY id').all()
  const generated = s.generateTidySuggestions({ now: BASE_NOW })
  assert.equal(generated.length, 3)

  const expectedGroups = [
    [ids.get('syn:3a'), ids.get('syn:3b')].sort(),
    [ids.get('syn:4a'), ids.get('syn:4b')].sort(),
    [ids.get('syn:5a'), ids.get('syn:5b'), ids.get('syn:5c')].sort(),
  ].sort((a, b) => a[0].localeCompare(b[0]))

  const listed = s.listSuggestions({ state: 'pending' })
  assert.equal(listed.length, 3)
  assert.deepEqual(listed.map(x => x.ids).sort((a, b) => a[0].localeCompare(b[0])), expectedGroups)
  for (const item of listed) {
    assert.equal(item.action, 'merge')
    assert.equal(item.state, 'pending')
    assert.equal(item.created, BASE_NOW)
    assert.ok(!item.reason.includes('林墨'))
  }

  // 幂等：重复生成不会增加行数
  s.generateTidySuggestions({ now: BASE_NOW + 1000 })
  assert.equal(s.listSuggestions({ state: 'all' }).length, 3)

  // notes 表逐行不变
  const afterNotes = s.db.prepare('SELECT * FROM notes ORDER BY id').all()
  assert.deepEqual(afterNotes, beforeNotes)
})

test('T6/R-1 整理建议：禁用时不运行；开启后经后台队列异步产出且 GET /suggestions 只读', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t, { providers: ['syn'] })
  f.message('水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。')
  const a = JSON.parse(await f.run('mneme_submit', {
    kind: '经验', topic: '颜料防干',
    body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。',
    quote: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。'
  }))
  f.message('水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。')
  const b = JSON.parse(await f.run('mneme_submit', {
    kind: '经验', topic: '水彩保存',
    body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。',
    quote: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。'
  }))
  f.stop()
  for (let i = 0; i < 6; i++) await turn()

  // 后台禁用时：不运行整理建议，不写库
  assert.equal((await f.request('/suggestions')).body.total, 0)

  // 开启后台后，有写入的轮次经队列异步产出建议
  const cfg = await f.request('', { provider: 'syn', model: 'syn-model', enabled: true, review: 'off', budget: 1800, hints: true })
  assert.equal(cfg.status, 200)
  f.message('林墨平时喜欢喝桂花乌龙茶')
  await f.run('mneme_submit', {
    kind: '用户', topic: '饮品偏好', body: '林墨平时喜欢喝桂花乌龙茶', quote: '林墨平时喜欢喝桂花乌龙茶'
  })
  f.stop()
  for (let i = 0; i < 16; i++) await turn()

  const res = await f.request('/suggestions')
  assert.equal(res.status, 200)
  assert.equal(res.body.total, 1)
  assert.equal(res.body.items[0].action, 'merge')
  assert.deepEqual(res.body.items[0].ids, [a.id, b.id].sort())
  assert.equal((await f.request('/suggestions', { x: 1 })).status, 405)
  assert.equal((await f.request('/suggestions', undefined, 'guest')).status, 403)
})

test('R-1 整理建议性能与增量：1500 条夹具快速生成、无变更增量短路、异步分片结果一致', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  const kindsList = ['用户', '关系', '助手', '经验', '近期']
  const vocabA = ['晨露','暮云','青苔','松针','石阶','木桥','风铃','纸鸢','藤蔓','溪流','白鹭','竹影','荷叶','霜花','星尘','琥珀','琉璃','珊瑚','青瓷','素笺']
  const vocabB = ['临摹','速写','拓印','装裱','晾晒','研磨','调色','勾勒','晕染','留白','裁剪','折页','编目','归档','标注','校对','测绘','记录','整理','复盘']
  const vocabC = ['蕨类','苔藓','兰草','银杏','枫叶','垂柳','芦苇','桂树','紫藤','山茶','木槿','海棠','水仙','菖蒲','薄荷','迷迭','薰衣','丁香','杜鹃','茉莉']
  const vocabD = ['东岸','西岭','南湾','北坡','中庭','阁楼','画室','花房','书廊','露台','拱门','长亭','小径','回廊','水榭','石桥','林间','山麓','港畔','广场']
  for (let i = 0; i < 1494; i++) {
    const k = kindsList[i % kindsList.length]
    const a = vocabA[i % vocabA.length]
    const b = vocabB[Math.floor(i / 20) % vocabB.length]
    const c = vocabC[Math.floor(i / 400) % vocabC.length]
    const d = vocabD[(i * 7) % vocabD.length]
    const code = (i * 2654435761 >>> 0).toString(36)
    s.put({
      kind: k,
      topic: `主题${code}_${i}`,
      body: `${d}${a}${b}${c}样本${code}序${i}值${(i * 97 + 13).toString(36)}`,
      src: `perf:${i}`,
      ts: BASE_NOW - (i % 10) * DAY,
      origin: '历史重放'
    })
  }
  // 植入 3 组近似重复（共 6 条，总计 1500 条）
  const d1a = s.put({ kind: '用户', topic: '重复笔刷', body: '林墨喜欢用细头水彩笔描绘叶脉边缘线条。', src: 'perf:d1a', ts: BASE_NOW - 5 * DAY, origin: '历史重放' })
  const d1b = s.put({ kind: '用户', topic: '重复笔刷', body: '林墨平时用细头水彩笔勾勒叶脉边缘细节。', src: 'perf:d1b', ts: BASE_NOW - 2 * DAY, origin: '会话主判' })
  const d2a = s.put({ kind: '经验', topic: '调色技巧A', body: '调配深橄榄绿时先加少量赭石再混入靛蓝会更沉稳耐看。', src: 'perf:d2a', ts: BASE_NOW - 6 * DAY, origin: '历史重放' })
  const d2b = s.put({ kind: '经验', topic: '调色技巧B', body: '调配深橄榄绿时先加少量赭石再混入靛蓝会更沉稳。', src: 'perf:d2b', ts: BASE_NOW - 1 * DAY, origin: '会话主判' })
  const d3a = s.put({ kind: '关系', topic: '固定问候', body: '每天开工前林墨会和小砚核对当天的画稿清单。', src: 'perf:d3a', ts: BASE_NOW - 4 * DAY, origin: '历史重放' })
  const d3b = s.put({ kind: '关系', topic: '固定问候', body: '开工前林墨习惯先跟小砚过一遍画稿清单。', src: 'perf:d3b', ts: BASE_NOW - 1 * DAY, origin: '会话主判' })
  assert.equal(s.all(BASE_NOW).length, 1500)

  // 1. 首次 1500 条生成耗时（放宽到 1500ms 防 CI 抖动，实际应远低于 300ms）
  const t0 = performance.now()
  const first = s.generateTidySuggestions({ now: BASE_NOW })
  const dtFirst = performance.now() - t0
  assert.equal(first.length, 3)
  assert.ok(dtFirst < 1500, `1500 notes took ${dtFirst.toFixed(1)}ms`)

  const expected = [
    [d1a, d1b].sort(),
    [d2a, d2b].sort(),
    [d3a, d3b].sort(),
  ].sort((a, b) => a[0].localeCompare(b[0]))
  assert.deepEqual(s.listSuggestions({ state: 'pending' }).map(x => x.ids).sort((a, b) => a[0].localeCompare(b[0])), expected)

  // 2. 无新增数据第二次调用：增量短路，直接返回 [] 且极快
  const t1 = performance.now()
  const second = s.generateTidySuggestions({ now: BASE_NOW + 1000 })
  const dtSecond = performance.now() - t1
  assert.deepEqual(second, [])
  assert.ok(dtSecond < 200, `no-op incremental took ${dtSecond.toFixed(1)}ms`)

  // 3. 新增 1 条与 d3 同主题的条目：增量只扫新条目并产出新合并簇
  const d3c = s.put({ kind: '关系', topic: '固定问候', body: '林墨早晨画画前总要和小砚对一下清单。', src: 'perf:d3c', ts: BASE_NOW + 2000, origin: '会话主判' })
  const inc = s.generateTidySuggestions({ now: BASE_NOW + 2000 })
  assert.equal(inc.length, 1)
  assert.deepEqual(inc[0].ids, [d3a, d3b, d3c].sort())

  // 4. 异步分片版本产出结果与同步版逐条一致
  const s2 = freshStore(t)
  for (const n of syntheticNotes) s2.put(n)
  const asyncRes = await s2.generateTidySuggestionsAsync({ now: BASE_NOW, sliceMs: 10 })
  const s3 = freshStore(t)
  for (const n of syntheticNotes) s3.put(n)
  const syncRes = s3.generateTidySuggestions({ now: BASE_NOW })
  assert.deepEqual(
    asyncRes.map(x => ({ action: x.action, ids: x.ids, reason: x.reason })).sort((a, b) => a.ids[0].localeCompare(b.ids[0])),
    syncRes.map(x => ({ action: x.action, ids: x.ids, reason: x.reason })).sort((a, b) => a.ids[0].localeCompare(b.ids[0]))
  )
})

test('T7 管理页端点：GET /catalog 返回目录结构且严格只读', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t)
  f.message('林墨喜欢喝桂花乌龙茶')
  await f.run('mneme_submit', { kind: '用户', topic: '饮品偏好', body: '林墨喜欢喝桂花乌龙茶', quote: '林墨喜欢喝桂花乌龙茶' })

  const res = await f.request('/catalog')
  assert.equal(res.status, 200)
  assert.ok(res.body.text.includes('饮品偏好'))
  assert.ok(res.body.bytes <= 200)
  assert.equal(res.body.budget, 200)
  assert.ok(typeof res.body.hash === 'string' && res.body.hash.length === 64)
  assert.deepEqual(res.body.byKind['用户'], ['饮品偏好'])
  assert.equal((await f.request('/catalog', { x: 1 })).status, 405)
  assert.equal((await f.request('/catalog', undefined, 'guest')).status, 403)
})

test('T7 管理页端点：GET /recalls 环形缓冲最多 50 条且不含 body 原文', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t)
  f.message('林墨喜欢喝桂花乌龙茶')
  const { id } = JSON.parse(await f.run('mneme_submit', {
    kind: '用户', topic: '饮品偏好', body: '林墨喜欢喝桂花乌龙茶', quote: '林墨喜欢喝桂花乌龙茶'
  }))

  for (let i = 0; i < 55; i++) {
    await f.run('mneme_recall', { query: i === 54 ? '乌龙茶' : `测试词${i}` })
  }
  const res = await f.request('/recalls')
  assert.equal(res.status, 200)
  assert.equal(res.body.total, 50)
  assert.equal(res.body.limit, 50)
  assert.equal(res.body.items.length, 50)

  const latest = res.body.items[0]
  assert.equal(typeof latest.ts, 'number')
  assert.ok(Array.isArray(latest.terms) && latest.terms.includes('乌龙'))
  assert.equal(latest.matched, 1)
  assert.equal(latest.folded, 0)
  assert.deepEqual(latest.ids, [id])
  assert.equal(Object.hasOwn(latest, 'body'), false)
  assert.equal(Object.hasOwn(latest, 'quote'), false)
  assert.ok(!JSON.stringify(res.body).includes('林墨喜欢喝桂花乌龙茶'))

  assert.equal((await f.request('/recalls', { x: 1 })).status, 405)
  assert.equal((await f.request('/recalls', undefined, 'guest')).status, 403)
})

test('T7 管理页端点：/recalls 纯内存不落盘', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f1 = createHostFixture(t)
  f1.message('林墨喜欢喝桂花乌龙茶')
  await f1.run('mneme_recall', { query: '乌龙茶' })
  assert.equal((await f1.request('/recalls')).body.total, 1)

  const f2 = createHostFixture(t)
  assert.equal((await f2.request('/recalls')).body.total, 0)
})

test('R-2 historyHint 降噪：active 得分高于过期时不提示，仅过期命中或过期得分更高时仍提示', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  for (const n of syntheticNotes) s.put(n)

  // 宽泛查询「水彩颜料防干」：active（水彩保存/颜料防干）命中多个词，过期（冷压水彩纸）仅命中「水彩」
  const broad = s.recall('水彩颜料防干', { now: BASE_NOW })
  assert.ok(broad.results.length >= 1)
  assert.equal(broad.meta.historyHint, undefined)

  // 只命中过期条目：「城南画材市场」
  const onlyExpired = s.recall('城南画材市场', { now: BASE_NOW })
  assert.equal(onlyExpired.results.length, 0)
  assert.equal(onlyExpired.meta.historyHint, '另有1条已降级的相关记录，可用include_history查')

  // active 与过期都命中，但过期得分 >= active 得分：「城南水彩纸」
  const expiredWins = s.recall('城南水彩纸', { now: BASE_NOW })
  assert.ok(expiredWins.results.length >= 1)
  assert.equal(expiredWins.meta.historyHint, '另有1条已降级的相关记录，可用include_history查')
})

test('R-3 自动召回词表收紧：覆盖漏报起源词与泛指误报（正反例各 >= 8 条）', () => {
  const positives = [
    ['你记得我的职业是什么吗', '身份'],
    ['关于我的背景你还记得多少', '身份'],
    ['我们最开始是在哪儿聊起来的', '起源'],
    ['一开始为什么会选这个名字', '起源'],
    ['当初给小砚取名是怎么来的', '起源'],
    ['你还记得平时怎么叫我吗', '关系'],
    ['我们是怎么约定相处方式的', '关系'],
    ['我们约好怎么称呼来着', '关系'],
    ['我平时喜欢喝什么茶', '偏好'],
    ['按我习惯来排版就行', '偏好'],
  ]
  for (const [text, expected] of positives) {
    assert.equal(matchAutoRecallTopic(text), expected, `should match: ${text}`)
  }

  const negatives = [
    '我们之前跑过的单测脚本在哪',
    '咱们先把这个报错修了再说',
    '等会儿构建完了叫我一声',
    '下班前喊我一起核对清单',
    '我待会再叫你跑一遍回归',
    '帮我把这段 JSON 格式化一下',
    'SQLite 的 WAL 模式有什么特点',
    '今天下午两点提醒我开会',
    '把 test 目录下的单测跑一遍',
  ]
  for (const text of negatives) {
    assert.equal(matchAutoRecallTopic(text), null, `should not match: ${text}`)
  }
})

test('R-4 M月D日跨年：12月写1月日期取次年，1月写12月日期保持同年', () => {
  const decWrite = Date.UTC(2026, 11, 10, 8, 0, 0) // 2026-12-10
  // 12 月写「1月5日」计划 -> 解析为 2027-01-05
  assert.equal(detectPendingCheck('林墨计划1月5日去星港植物馆', Date.UTC(2026, 11, 18), decWrite), false)
  assert.equal(detectPendingCheck('林墨计划1月5日去星港植物馆', Date.UTC(2027, 0, 6), decWrite), true)

  const janWrite = Date.UTC(2026, 0, 10, 8, 0, 0) // 2026-01-10
  // 1 月写「12月20日」计划 -> 保持 2026-12-20
  assert.equal(detectPendingCheck('林墨打算12月20日举办标本画展', Date.UTC(2026, 11, 18), janWrite), false)
  assert.equal(detectPendingCheck('林墨打算12月20日举办标本画展', Date.UTC(2026, 11, 21), janWrite), true)

  // 1 月 15 日写「1月5日」计划（早于 ts 不足 6 个月）-> 保持当年 2026-01-05
  const midJan = Date.UTC(2026, 0, 15, 8, 0, 0)
  assert.equal(detectPendingCheck('林墨计划1月5日提交样稿', Date.UTC(2026, 0, 18), midJan), true)
})

test('R-5 对拍测试：300 条随机合成数据上，倒排前缀索引与暴力 isDuplicate 全对比完全一致', () => {
  // 确定性 LCG 伪随机生成器
  let seed = 20261218
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  const kindsList = ['用户', '关系', '助手', '经验', '近期']
  const stems = [
    '林墨喜欢用细头水彩笔描绘叶脉纹理',
    '星港植物馆冬季标本展展出蕨类图谱',
    '桂花乌龙茶冲泡水温控制在九十度左右',
    '水彩颜料盖上湿棉片隔夜也能保持湿润',
    '小砚这个名字来自书桌上的青石旧砚台',
    '画稿装裱前需要在阴凉处平铺晾干两天',
  ]
  const tails = ['', '细节', '记录', '偏好', '说明', '习惯', '版本一', '版本二', '补充内容', '额外备注信息']
  const rows = []
  for (let i = 0; i < 300; i++) {
    const kind = kindsList[Math.floor(rand() * kindsList.length)]
    const stem = stems[Math.floor(rand() * stems.length)]
    const tail = tails[Math.floor(rand() * tails.length)]
    const topic = rand() < 0.2 ? `共享主题${Math.floor(rand() * 8)}` : `独立主题${i}`
    const body = rand() < 0.5 ? `${stem}${tail}` : `${stem.slice(0, 6 + Math.floor(rand() * 10))}${tail}${i % 17}`
    rows.push({ id: `id_${String(i).padStart(4, '0')}`, kind, topic, body, ts: BASE_NOW - i * 1000 })
  }

  const indexed = findSimilarPairsIndexed(rows, 0.6).map(p => p.join('|')).sort()
  const brute = []
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      if (isDuplicate(rows[i], rows[j], 0.6)) brute.push([rows[i].id, rows[j].id].sort().join('|'))
    }
  }
  brute.sort()
  assert.ok(brute.length > 0)
  assert.deepEqual(indexed, brute)
})

test('R-5 代表制聚类：链式 A~B~C 不桥接、组上限 5 且成员与代表满足不变量', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)

  // 1. 链式夹具：A(最新) ~ B(中间) ~ C(最旧)，但 A 与 C 相似度 < 0.6 且 topic 互异
  const bodyA = '一二三四五六七八九十甲乙丙丁戊己'
  const bodyB = '一二三四五六七八九十甲乙丙丁庚辛'
  const bodyC = '一二三四五六七八九十甲乙壬癸庚辛'
  assert.ok(similarity(bodyA, bodyB) >= 0.6)
  assert.ok(similarity(bodyB, bodyC) >= 0.6)
  assert.ok(similarity(bodyA, bodyC) < 0.6)

  const idA = s.put({ kind: '经验', topic: '链条甲', body: bodyA, src: 'chain:a', ts: BASE_NOW - 1 * DAY, origin: '会话主判' })
  const idB = s.put({ kind: '经验', topic: '链条乙', body: bodyB, src: 'chain:b', ts: BASE_NOW - 2 * DAY, origin: '会话主判' })
  const idC = s.put({ kind: '经验', topic: '链条丙', body: bodyC, src: 'chain:c', ts: BASE_NOW - 3 * DAY, origin: '会话主判' })

  // 2. 组上限 5：8 条相似正文（不同 topic），应拆成 5 条与 3 条两组
  const capIds = []
  for (let i = 0; i < 8; i++) {
    capIds.push(s.put({
      kind: '用户',
      topic: `上限测试${i}`,
      body: `林墨平时习惯在星港画室里听雨声画蕨类插画作品第${i}幅`,
      src: `cap:${i}`,
      ts: BASE_NOW - (i + 1) * DAY,
      origin: '历史重放'
    }))
  }

  const created = s.generateTidySuggestions({ now: BASE_NOW })
  const byId = new Map(s.all(BASE_NOW).map(r => [r.id, r]))

  // 链式夹具中 C 不进 A 的组
  const chainGroup = created.find(g => g.ids.includes(idA))
  assert.ok(chainGroup)
  assert.deepEqual(chainGroup.ids, [idA, idB].sort())
  assert.equal(chainGroup.ids.includes(idC), false)

  // 8 条相似条目拆为 5 + 3 两组
  const capGroups = created.filter(g => g.ids.some(id => capIds.includes(id)))
  assert.deepEqual(capGroups.map(g => g.ids.length).sort((a, b) => b - a), [5, 3])

  // 全局不变量：每组大小 <= 5，且每个成员与组内最新代表满足 isDuplicate(rep, member, 0.6)
  for (const g of created) {
    assert.ok(g.ids.length >= 2 && g.ids.length <= 5)
    const members = g.ids.map(id => byId.get(id)).sort((a, b) => b.ts - a.ts || a.id.localeCompare(b.id))
    const rep = members[0]
    for (const m of members.slice(1)) {
      assert.equal(isDuplicate(rep, m, 0.6), true)
    }
  }
})

test('R-6 historyHint 严格大于与最小门槛：平局/active略高不提示，过期明显更高/active为0提示', t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  s.put({
    kind: '用户', topic: '画室设备', body: '林墨在星港画室使用台灯和冷压画板。',
    src: 'r6:active', ts: BASE_NOW - 5 * DAY, origin: '会话主判'
  })
  s.put({
    kind: '近期', topic: '画室旧采买', body: '林墨去星港画室附近的城南市场补冷压水彩纸。',
    src: 'r6:expired', ts: BASE_NOW - 20 * DAY, origin: '会话主判'
  })

  // 1. 平局（都命中「星港」「港画」「画室」3 词）-> 不提示
  const tie = s.recall('星港画室', { now: BASE_NOW })
  assert.equal(tie.results.length, 1)
  assert.equal(tie.meta.historyHint, undefined)

  // 2. active 略高（active 命中「星港」「港画」「画室」「台灯」，过期少「台灯」）-> 不提示
  const activeHigher = s.recall('星港画室台灯', { now: BASE_NOW })
  assert.equal(activeHigher.results.length, 1)
  assert.equal(activeHigher.meta.historyHint, undefined)

  // 3. 过期明显更高（过期命中「星港」「港画」「画室」「城南」「南市」「市场」6 词，active 命中前 3 词）-> 提示
  const expiredHigher = s.recall('星港画室城南市场', { now: BASE_NOW })
  assert.equal(expiredHigher.results.length, 1)
  assert.equal(expiredHigher.meta.historyHint, '另有1条已降级的相关记录，可用include_history查')

  // 4. active 为 0 且过期命中 >= 2 词 -> 提示
  const zeroActive = s.recall('城南市场水彩纸', { now: BASE_NOW })
  assert.equal(zeroActive.results.length, 0)
  assert.equal(zeroActive.meta.historyHint, '另有1条已降级的相关记录，可用include_history查')

  // 5. 多词查询下，过期仅命中 1 词（未达最小门槛 2）-> 不提示
  const weakExpired = s.recall('市场火箭', { now: BASE_NOW })
  assert.equal(weakExpired.results.length, 0)
  assert.equal(weakExpired.meta.historyHint, undefined)
})

test('R-7 整理建议去重取代：新建议重叠旧 pending 时将旧建议置 superseded 并记录取代者（增量与全量）', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)
  const id1 = s.put({ kind: '关系', topic: '称呼约定', body: '林墨叫助手小砚，回复简短温和。', src: 'r7:1', ts: BASE_NOW - 10 * DAY, origin: '历史重放' })
  const id2 = s.put({ kind: '关系', topic: '称呼约定', body: '林墨平时叫助手小砚，喜欢温和口吻。', src: 'r7:2', ts: BASE_NOW - 5 * DAY, origin: '会话主判' })

  const beforeNotes = s.db.prepare('SELECT * FROM notes ORDER BY id').all()
  const g1 = s.generateTidySuggestions({ now: BASE_NOW })
  assert.equal(g1.length, 1)
  const oldSugId = g1[0].id
  assert.deepEqual(g1[0].ids, [id1, id2].sort())

  // 1. 增量路径：插入一条更新的同主题相似条目
  const id3 = s.put({ kind: '关系', topic: '称呼约定', body: '林墨一直叫助手小砚，约定回复简洁温和。', src: 'r7:3', ts: BASE_NOW - 1 * DAY, origin: '会话主判' })
  const g2 = s.generateTidySuggestions({ now: BASE_NOW + 1000 })
  assert.equal(g2.length, 1)
  const newSugId = g2[0].id
  assert.deepEqual(g2[0].ids, [id1, id2, id3].sort())

  const pendingInc = s.listSuggestions({ state: 'pending' })
  assert.equal(pendingInc.length, 1)
  assert.equal(pendingInc[0].id, newSugId)

  const allInc = s.listSuggestions({ state: 'all' })
  assert.equal(allInc.length, 2)
  const oldRow = allInc.find(r => r.id === oldSugId)
  assert.equal(oldRow.state, 'superseded')
  assert.equal(oldRow.superseded_by, newSugId)

  // 2. 全量路径（force: true）+ 异步路径：再插入更新条目后全量重跑，pending 仍只剩 1 条
  const id4 = s.put({ kind: '关系', topic: '称呼约定', body: '林墨习惯叫助手小砚，偏好简短温和回复。', src: 'r7:4', ts: BASE_NOW + 2000, origin: '会话主判' })
  const g3 = await s.generateTidySuggestionsAsync({ now: BASE_NOW + 3000, force: true })
  assert.equal(g3.length, 1)
  const latestSugId = g3[0].id
  assert.deepEqual(g3[0].ids, [id1, id2, id3, id4].sort())

  const pendingFull = s.listSuggestions({ state: 'pending' })
  assert.equal(pendingFull.length, 1)
  assert.equal(pendingFull[0].id, latestSugId)

  const allFull = s.listSuggestions({ state: 'all' })
  assert.equal(allFull.length, 3)
  assert.equal(allFull.find(r => r.id === newSugId).state, 'superseded')
  assert.equal(allFull.find(r => r.id === newSugId).superseded_by, latestSugId)

  // 只改 tidy_suggestions，不动 notes（除本测试显式写入的 id3/id4 外，id1/id2 原样不变）
  const afterNotes = s.db.prepare('SELECT * FROM notes WHERE id IN (?,?) ORDER BY id').all(id1, id2)
  assert.deepEqual(afterNotes, beforeNotes)
})

test('R-7 管理页 /suggestions 默认仅返回 pending，?state=all 返回全部含 superseded', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const f = createHostFixture(t, { providers: ['syn'] })
  await f.request('', { provider: 'syn', model: 'syn-model', enabled: true, review: 'off', budget: 1800, hints: true })

  f.message('林墨喜欢喝桂花乌龙茶，平时冲泡不加糖也不加奶。', '', BASE_NOW - 10 * DAY)
  await f.run('mneme_submit', { kind: '用户', topic: '饮品偏好甲', body: '林墨喜欢喝桂花乌龙茶，平时冲泡不加糖也不加奶。', quote: '林墨喜欢喝桂花乌龙茶，平时冲泡不加糖也不加奶。' })
  f.message('林墨喜欢喝桂花乌龙茶，平时冲泡不加糖也不加冰。', '', BASE_NOW - 5 * DAY)
  await f.run('mneme_submit', { kind: '用户', topic: '饮品偏好乙', body: '林墨喜欢喝桂花乌龙茶，平时冲泡不加糖也不加冰。', quote: '林墨喜欢喝桂花乌龙茶，平时冲泡不加糖也不加冰。' })
  f.stop()
  for (let i = 0; i < 16; i++) await turn()

  const first = await f.request('/suggestions')
  assert.equal(first.status, 200)
  assert.equal(first.body.total, 1)

  // 推进到次日 UTC，再写入第 3 条相似条目触发新一轮 tidy
  t.mock.timers.tick(DAY)
  f.message('林墨喜欢喝桂花乌龙茶，平时冲泡不加糖。', '', BASE_NOW + DAY)
  await f.run('mneme_submit', { kind: '用户', topic: '饮品偏好丙', body: '林墨喜欢喝桂花乌龙茶，平时冲泡不加糖。', quote: '林墨喜欢喝桂花乌龙茶，平时冲泡不加糖。' })
  f.stop()
  for (let i = 0; i < 16; i++) await turn()

  const pend = await f.request('/suggestions')
  assert.equal(pend.status, 200)
  assert.equal(pend.body.total, 1)
  assert.equal(pend.body.items[0].ids.length, 3)

  const all = await f.request('/suggestions?state=all')
  assert.equal(all.status, 200)
  assert.equal(all.body.total, 2)
  const sup = all.body.items.find(x => x.state === 'superseded')
  assert.ok(sup)
  assert.equal(sup.superseded_by, pend.body.items[0].id)
})

test('R-8 整理建议成因：区分 similar 与 sameTopic（同时成立记 similar）并支持 /suggestions?basis= 过滤', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: BASE_NOW })
  const s = freshStore(t)

  // 1. 正文高度相似 + 不同 topic -> basis: 'similar'
  const simA = s.put({ kind: '经验', topic: '颜料甲', body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。', src: 'r8:sim1', ts: BASE_NOW - 6 * DAY, origin: '历史重放' })
  const simB = s.put({ kind: '经验', topic: '颜料乙', body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。', src: 'r8:sim2', ts: BASE_NOW - 2 * DAY, origin: '会话主判' })

  // 2. 同 topic + 正文高度相似（两条件同时成立）-> basis: 'similar'
  const bothA = s.put({ kind: '用户', topic: '饮品习惯', body: '林墨平时喜欢喝桂花乌龙茶而且从来不加糖。', src: 'r8:both1', ts: BASE_NOW - 7 * DAY, origin: '历史重放' })
  const bothB = s.put({ kind: '用户', topic: '饮品习惯', body: '林墨平时喜欢喝桂花乌龙茶，从来不加糖。', src: 'r8:both2', ts: BASE_NOW - 3 * DAY, origin: '会话主判' })

  // 3. 同 topic + 正文不相似（< 0.6）-> basis: 'sameTopic'，reason 提示人工判断
  const topicA = s.put({ kind: '关系', topic: '画室约定', body: '每周五晚上一起复盘本周完成的植物线稿。', src: 'r8:top1', ts: BASE_NOW - 8 * DAY, origin: '历史重放' })
  const topicB = s.put({ kind: '关系', topic: '画室约定', body: '提交草图时先标清光线方向和纸张克重，方便统一批注。', src: 'r8:top2', ts: BASE_NOW - 1 * DAY, origin: '会话主判' })

  const created = s.generateTidySuggestions({ now: BASE_NOW })
  assert.equal(created.length, 3)

  const gSim = created.find(x => x.ids.includes(simA) && x.ids.includes(simB))
  const gBoth = created.find(x => x.ids.includes(bothA) && x.ids.includes(bothB))
  const gTopic = created.find(x => x.ids.includes(topicA) && x.ids.includes(topicB))

  assert.equal(gSim.basis, 'similar')
  assert.match(gSim.reason, /最高 0\.\d{2}/)

  assert.equal(gBoth.basis, 'similar')

  assert.equal(gTopic.basis, 'sameTopic')
  assert.match(gTopic.reason, /0\.\d{2}–0\.\d{2}/)
  assert.match(gTopic.reason, /可能是新旧版本或不同侧面，需人工判断，不建议批量采纳/)

  assert.equal(s.listSuggestions({ basis: 'similar' }).length, 2)
  assert.equal(s.listSuggestions({ basis: 'sameTopic' }).length, 1)

  // 管理页 HTTP 过滤验证
  const f = createHostFixture(t, { providers: ['syn'] })
  await f.request('', { provider: 'syn', model: 'syn-model', enabled: true, review: 'off', budget: 1800, hints: true })
  f.message('水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。')
  await f.run('mneme_submit', { kind: '经验', topic: '颜料甲', body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。', quote: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取使用。' })
  f.message('水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。')
  await f.run('mneme_submit', { kind: '经验', topic: '颜料乙', body: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。', quote: '水彩颜料挤出后盖湿棉片可以防止干裂结块，隔夜也能直接蘸取。' })
  f.stop()
  for (let i = 0; i < 16; i++) await turn()

  const onlySim = await f.request('/suggestions?basis=similar')
  assert.equal(onlySim.status, 200)
  assert.equal(onlySim.body.total, 1)
  assert.equal(onlySim.body.items[0].basis, 'similar')

  const onlyTopic = await f.request('/suggestions?basis=sameTopic')
  assert.equal(onlyTopic.status, 200)
  assert.equal(onlyTopic.body.total, 0)

  // 非法 basis 返回 400
  assert.equal((await f.request('/suggestions?basis=invalid')).status, 400)
})
