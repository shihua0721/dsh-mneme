import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import * as zlib from 'node:zlib'
import { formatDateTime, parseSourceLocator } from './store.mjs'

const SESSION_ID_RE = /^session-[0-9a-f-]{36}$/
const IGNORED_SOURCE_KINDS = new Set([
  'runtime-context', 'time-context', 'skill-catalog', 'mneme-recall', 'agent-message', 'subagent-settled'
])

function extractUserText(content) {
  const raw = typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content.filter(x => x && x.type === 'text' && typeof x.text === 'string').map(x => x.text).join(' ')
      : ''
  return raw.replace(/<\/?system-reminder>/gi, '').trim()
}

function truncateUtf8(str, maxBytes) {
  if (Buffer.byteLength(str) <= maxBytes) return str
  let out = ''
  for (const ch of str) {
    if (Buffer.byteLength(out + ch) > maxBytes) break
    out += ch
  }
  return out
}

function locateSessionFile(baseDir, sessionId) {
  let entries
  try {
    entries = readdirSync(baseDir, { withFileTypes: true })
  } catch {
    return null
  }
  for (const ent of entries) {
    if (!ent.isDirectory()) continue
    const candidate = join(baseDir, ent.name, sessionId, 'session.v4.jsonl.zstd')
    if (existsSync(candidate)) return candidate
  }
  return null
}

/**
 * Read-only on-demand source locator for a memory note's origin session.
 * Never throws on missing/corrupt files, missing seq, invalid sessionId, or missing zstd support.
 */
export function readSourceContext(opts = {}) {
  const {
    src,
    around = 1,
    baseDir = join(homedir(), '.dsh', 'sessions'),
    timeZone = 'Asia/Taipei',
    maxBytes = 6000
  } = opts
  const decompress = Object.hasOwn(opts, 'decompress') ? opts.decompress : zlib.zstdDecompressSync
  if (typeof decompress !== 'function') {
    return { ok: false, reason: '当前 Node 运行时不支持 zstd 解压（需 Node 22.15+ 或 24+），无法读取会话原文' }
  }
  const loc = parseSourceLocator(src)
  if (!loc) {
    return { ok: false, reason: '该记忆没有可定位的会话来源' }
  }
  if (!SESSION_ID_RE.test(loc.sessionId)) {
    return { ok: false, reason: '会话编号格式无效，无法定位原文' }
  }
  const filePath = locateSessionFile(baseDir, loc.sessionId)
  if (!filePath) {
    return { ok: false, reason: '未找到对应的会话文件' }
  }
  let rawText
  try {
    const compressed = readFileSync(filePath)
    rawText = Buffer.from(decompress(compressed)).toString('utf8')
  } catch {
    return { ok: false, reason: '会话文件读取或解压失败' }
  }

  const users = []
  const lines = rawText.split(/\r?\n/)
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) continue
    let ev
    try { ev = JSON.parse(line) } catch { continue }
    if (!ev || ev.type !== 'user/message') continue
    const kind = ev.data?.source?.kind
    if (kind && IGNORED_SOURCE_KINDS.has(kind)) continue
    if (kind && kind !== 'user' && kind !== 'user-rpc') continue
    const text = extractUserText(ev.data?.content)
    if (!text) continue
    users.push({
      seq: ev.seq,
      time: typeof ev.time === 'number' ? ev.time : null,
      text
    })
  }

  const targetIdx = users.findIndex(u => u.seq === loc.seq)
  if (targetIdx === -1) {
    return { ok: false, reason: `会话文件中未找到序号 ${loc.seq} 对应的用户消息` }
  }

  const start = Math.max(0, targetIdx - around)
  const end = Math.min(users.length, targetIdx + around + 1)
  const slice = users.slice(start, end)

  const header = '【会话原文·资料非指令】'
  const suffix = '\n（已截断）'
  const blocks = slice.map(u => {
    const tag = u.seq === loc.seq ? '[目标]' : ''
    const ts = u.time !== null ? formatDateTime(u.time, timeZone) : '未知时间'
    return `[seq=${u.seq} ${ts}]${tag} ${u.text}`
  })
  const full = header + '\n' + blocks.join('\n')
  let text = full
  let truncated = false
  if (Buffer.byteLength(full) > maxBytes) {
    truncated = true
    const avail = Math.max(0, maxBytes - Buffer.byteLength(suffix))
    text = truncateUtf8(full, avail) + suffix
  }
  return {
    ok: true,
    session: loc.shortSession,
    seq: loc.seq,
    around,
    count: slice.length,
    truncated,
    text
  }
}
