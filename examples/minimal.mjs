import { open } from '../src/store.mjs'

// Synthetic data only. No host, files or network required.
const memory = open(':memory:')
try {
  const id = memory.put({
    kind: '用户', topic: '图表配色', body: '示例用户偏好蓝色图表。',
    src: 'demo:1', ts: Date.now(), origin: '示例'
  })
  console.log('提交：', memory.search('图表')[0].body)
  const next = memory.replace(id, '示例用户偏好绿色图表。', { id: 'demo:2', time: Date.now() })
  console.log('纠正：', memory.search('图表')[0].body)
  memory.replace(next, '', { id: 'demo:3', time: Date.now() })
  console.log('撤销后的匹配数：', memory.search('图表').length)
} finally {
  memory.db.close()
}
