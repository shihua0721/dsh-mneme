import test from 'node:test'
import assert from 'node:assert/strict'
import { open, sensitive } from '../src/store.mjs'
import { createQueue } from '../src/queue.mjs'

function fresh(t) {
  const s = open(':memory:')
  t.after(() => s.db.close())
  return s
}
const note = { kind: '用户', topic: '图表配色', body: '示例用户偏好蓝色图表。',
  src: 'sample:1', ts: 100, origin: '示例' }

test('提交：相同来源重复提交只写一条，拒绝敏感字段', t => {
  const s = fresh(t)
  const id = s.put(note)
  assert.match(id, /^[a-f0-9]{24}$/)
  assert.equal(s.put(note), id)
  assert.throws(() => s.put({ ...note, body: '密码字段不应保存' }), /敏感/)
  assert.ok(sensitive(['Bea', 'rer', ' '].join('')))
  assert.ok(sensitive(['sk', '-', 'x'.repeat(12)].join('')))
  assert.equal(s.all().length, 1)
})

test('纠正：旧内容不复活，迟到的复核不能覆盖新结论', t => {
  const s = fresh(t)
  const id = s.put(note)
  const prior = s.peers(note)
  const pending = s.put({ ...note, src: 'sample:2', body: '采用橙色。', ts: 200, pending: true })
  const row = s.db.prepare('SELECT * FROM notes WHERE id=?').get(pending)
  const next = s.replace(id, '改用绿色。', { id: 'sample:3', time: 300 })
  assert.equal(s.decide(row, prior, { ok: true, supersede: [id] }, row.body), false)
  assert.equal(s.put({ ...note, src: 'sample:4', ts: 400 }), null)
  assert.deepEqual(s.all().map(n => n.id), [next])
  assert.equal(s.all()[0].body, '改用绿色。')
})

test('撤销：重放、换来源和同主题改写均不能恢复', t => {
  const s = fresh(t)
  const id = s.put(note)
  assert.equal(s.replace(id, '', { id: 'sample:2', time: 200 }), null)
  assert.equal(s.put(note), null)
  assert.equal(s.put({ ...note, src: 'sample:3', origin: '历史重放' }), null)
  assert.equal(s.put({ ...note, src: 'sample:4', topic: ' 图表 配色 ', body: '图表首选蓝色。', ts: 300 }), null)
  assert.deepEqual(s.search('图表'), [])
})

test('回查：只返回有效条目，排除过期、待审和争议项', t => {
  const s = fresh(t)
  const id = s.put(note)
  s.put({ ...note, kind: '近期', body: '图表展览。', ts: Date.now() - 15 * 86400000 })
  s.put({ ...note, body: '图表预览。', pending: true })
  s.put({ ...note, body: '图表导出。', disputed: true })
  assert.deepEqual(s.search('图表').map(n => n.id), [id])
  assert.deepEqual(s.search('无关'), [])
})

test('队列：限流从 5 分钟退避至 6 小时封顶，到期才重试', async t => {
  const s = fresh(t)
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  let calls = 0
  const q = createQueue(s.db, async () => {
    if (++calls <= 9) throw Object.assign(new Error('synthetic'), { status: 429 })
  })
  try {
    q.add('review', 'sample', {}, 'demo')
    await q.kick()
    for (const [i, minutes] of [5, 10, 20, 40, 80, 160, 320, 360, 360].entries()) {
      assert.equal(q.stats().last_error, 'rate_limit')
      t.mock.timers.tick(minutes * 60000 - 1)
      await q.kick()
      assert.equal(calls, i + 1)
      t.mock.timers.tick(1)
      await q.kick()
      assert.equal(calls, i + 2)
    }
    assert.equal(q.stats().done, 1)
    assert.equal(q.stats().failed, 0)
  } finally {
    await q.close()
  }
})
