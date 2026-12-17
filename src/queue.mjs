import { setImmediate as yieldTurn } from 'node:timers/promises'

const minute = 60_000
const started = Math.floor(performance.timeOrigin)

// Never persist provider messages, URLs, credentials or request fragments.
function classify(error) {
  try {
    const text = [error?.status, error?.statusCode, error?.response?.status,
      error?.code, error?.type, error?.message ?? error].join(' ')
    if (/quota|balance|billing|credit|额度|余额|\b402\b/i.test(text)) return 'quota'
    if (/429|rate[ _-]*limit|too many requests|限流|频率/i.test(text)) return 'rate_limit'
    if (/timeout|timedout|超时/i.test(text)) return 'timeout'
  } catch { /* arbitrary thrown values */ }
  return 'handler_error'
}

// A dead local process can leave one durable claim. Never expire a live slow
// handler by time alone. As with any crash replay, side effects must be idempotent.
function dead({ owner, owner_started }) {
  if (owner === process.pid) return owner_started < started
  try { process.kill(owner, 0); return false }
  catch (e) { return e.code === 'ESRCH' }
}

// dailyLimit: maximum background model calls per UTC day. Failed calls count, main chat and local jobs do not.
// 100 is a conservative default. If you chat a lot, raise it through the plugin config (`dailyLimit`).
// It is a call count, not a cost or token cap.
export function createQueue(db, handler, { maxAttempts = 10, dailyLimit = 100 } = {}) {
  for (const value of [maxAttempts, dailyLimit]) {
    if (!Number.isSafeInteger(value) || value < 1) throw new RangeError('Invalid queue limit')
  }
  const day = 86400000
  const budgetReached = Symbol('daily limit')
  db.exec(`CREATE TABLE IF NOT EXISTS mneme_daily (
    id INTEGER PRIMARY KEY CHECK(id=1), utc_day INTEGER, calls INTEGER)`)
  const reserve = db.prepare(`INSERT INTO mneme_daily VALUES(1,?,1)
    ON CONFLICT(id) DO UPDATE SET utc_day=excluded.utc_day,
      calls=CASE WHEN utc_day<excluded.utc_day THEN 1 ELSE calls+1 END
    WHERE utc_day<excluded.utc_day OR (utc_day=excluded.utc_day AND calls<?)`)
  // Reserve immediately before streaming. Local jobs do not consume model calls.
  function reserveCall() {
    if (!reserve.run(Math.floor(Date.now()/day), dailyLimit).changes) throw budgetReached
  }
  db.exec(`CREATE TABLE IF NOT EXISTS mneme_queue (
    id INTEGER PRIMARY KEY, kind TEXT NOT NULL, key TEXT NOT NULL,
    payload TEXT, provider TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
    next_at INTEGER NOT NULL DEFAULT 0, last_error TEXT, failed_at INTEGER, owner INTEGER, owner_started INTEGER,
    UNIQUE(kind,key)
  );
  CREATE INDEX IF NOT EXISTS mneme_queue_ready ON mneme_queue(next_at,id) WHERE payload IS NOT NULL;
  CREATE INDEX IF NOT EXISTS mneme_queue_cool ON mneme_queue(provider,next_at)
    WHERE last_error IN ('rate_limit','quota');
  CREATE UNIQUE INDEX IF NOT EXISTS mneme_queue_single ON mneme_queue((1)) WHERE owner IS NOT NULL;
  `)

  const insert = db.prepare(`INSERT INTO mneme_queue(kind,key,payload,provider)
    VALUES(?,?,?,?) ON CONFLICT(kind,key) DO NOTHING`)
  const current = db.prepare('SELECT id,owner,owner_started FROM mneme_queue WHERE owner IS NOT NULL')
  const release = db.prepare(`UPDATE mneme_queue SET owner=NULL, owner_started=NULL
    WHERE id=? AND owner=? AND owner_started=?`)
  // Claim in one statement; never hold a transaction across an await. The failed
  // row doubles as a provider cooldown, including for jobs added after failure.
  const claim = db.prepare(`UPDATE mneme_queue SET owner=?, owner_started=? WHERE id=(
    SELECT q.id FROM mneme_queue q WHERE q.payload IS NOT NULL AND q.next_at <= ?
      AND NOT EXISTS (SELECT 1 FROM mneme_queue WHERE owner IS NOT NULL)
      AND NOT EXISTS (SELECT 1 FROM mneme_queue c WHERE c.provider=q.provider
        AND c.last_error IN ('rate_limit','quota') AND c.next_at > ?)
    ORDER BY (q.kind='replay'),q.next_at,q.id LIMIT 1
  ) RETURNING id,kind,key,payload,provider,attempts`)
  const succeed = db.prepare(`UPDATE mneme_queue SET payload=NULL, provider='', next_at=0,
    last_error=NULL, failed_at=NULL, owner=NULL, owner_started=NULL WHERE id=?`)
  const fail = db.prepare(`UPDATE mneme_queue SET attempts=attempts+1, next_at=?,
    last_error=?, failed_at=?, owner=NULL, owner_started=NULL WHERE id=?`)
  const defer = db.prepare(`UPDATE mneme_queue SET next_at=?,owner=NULL,owner_started=NULL WHERE id=?`)
  const exhaust = db.prepare(`UPDATE mneme_queue SET payload=NULL,attempts=attempts+1,
    last_error=?,failed_at=?,next_at=?,owner=NULL,owner_started=NULL WHERE id=?`)
  const counts = db.prepare(`SELECT
    count(*) FILTER (WHERE payload IS NOT NULL AND owner IS NULL) pending,
    count(owner) running, count(last_error) FILTER (WHERE payload IS NOT NULL) failed,
    count(*) FILTER (WHERE payload IS NULL AND last_error IS NULL) done,
    count(*) FILTER (WHERE payload IS NULL AND last_error IS NOT NULL) exhausted,
    (SELECT last_error FROM mneme_queue WHERE last_error IS NOT NULL
      ORDER BY failed_at DESC, id DESC LIMIT 1) last_error FROM mneme_queue`)

  let closed = false, active = null, cutoff = 0, storageError = null
  function add(kind, key, payload, provider = '') {
    if (closed) throw new Error('Queue closed')
    return insert.run(kind, key, JSON.stringify(payload), provider).changes === 1
  }

  async function drain() {
    try {
      await yieldTurn()
      while (!closed) {
        const prior = current.get()
        if (prior && dead(prior)) release.run(prior.id, prior.owner, prior.owner_started)
        const row = claim.get(process.pid, started, cutoff, cutoff)
        storageError = null
        if (!row) break
        const { id, kind, key, payload, provider, attempts } = row
        let error = null
        try { await handler({ kind, key, payload: JSON.parse(payload), provider }) }
        catch (e) { error = e === budgetReached ? e : classify(e) }
        try {
          if (error === budgetReached) {
            defer.run((Math.floor(Date.now()/day)+1)*day, id)
            await yieldTurn()
            continue
          }
          if (!error) succeed.run(id)
          else {
            const delay = Math.min(360, 5 * 2 ** attempts) * minute
            const now = Date.now()
            if (attempts + 1 >= maxAttempts) exhaust.run(error, now, now + delay, id)
            else fail.run(now + delay, error, now, id)
          }
        } catch (e) {
          release.run(id, process.pid, started)
          throw e
        }
        await yieldTurn()
      }
    } catch {
      storageError = 'queue_error'
    } finally {
      active = null
    }
  }

  function kick() {
    if (closed) return
    // Freeze eligibility until another explicit kick, even on a long drain.
    cutoff = Date.now()
    return active ??= drain()
  }
  function stats() {
    const currentDay = Math.floor(Date.now()/day)
    const dailyCalls = db.prepare('SELECT calls FROM mneme_daily WHERE utc_day=?').get(currentDay)?.calls ?? 0
    const result = { ...counts.get(), dailyCalls, dailyLimit, maxAttempts }
    if (result.last_error && !['quota', 'rate_limit', 'timeout', 'handler_error'].includes(result.last_error)) {
      result.last_error = 'handler_error'
    }
    if (storageError) result.last_error = storageError
    return result
  }
  async function close() {
    closed = true
    await active
  }
  return { add, kick, stats, close, reserveCall }
}
