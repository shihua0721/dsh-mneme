# Changelog

All notable changes to this project will be documented in this file.

## [0.4.0] - 2026-12-20 (pre-release)

### Added

- Three built-in skins with inline SVG scenes. Mneme and Psyche share the `fia-skin` preference across browser tabs on the same origin. No changes to memory storage, APIs, or prompt injection.
- 新增黄昏神殿、爱琴海晨光、星夜与蝴蝶（默认）三套皮肤，场景使用内联 SVG。Mneme 与 Psyche 通过 `fia-skin` 在同源标签页间同步选择。记忆存储、接口和提示词注入不变。

## [0.3.1] - 2026-12-18 (pre-release)

### Added

- Recall source locator `where` (`{ date, channel?, seq, session }`, formatted in `Asia/Taipei`) on session-backed recall items; non-session sources (such as manual imports) omit `where`. Full session transcripts are never injected by default (`src/store.mjs`, `src/index.js`).
- Citation-quote matching in recall: terms not matched in `topic`/`body`/`id` are scored against preloaded cached `citations.quote` at lower weight (0.5 vs 1.0 per term); quote-only matches are flagged with `viaQuote: true` and rank behind equal-score summary matches (`src/store.mjs`, `src/index.js`).
- Optional `limit` parameter (`"1"`–`"20"`, default `"5"`) on `mneme_recall`, plus `meta.note` clarifying that `matched` counts matching memory notes rather than event occurrences (`src/store.mjs`, `src/index.js`).
- On-demand read-only tool `mneme_source(id, around?)`: reads the target user message and `around` (`"0"`–`"3"`, default `"1"`) neighboring user messages from `~/.dsh/sessions/<cwd>/<sessionId>/session.v4.jsonl.zstd` (requires `id` recalled in the current owner turn, strips `</system-reminder>`, caps output at 6000 UTF-8 bytes, degrades gracefully when `zlib.zstdDecompressSync` is unavailable). Session transcripts are private local data and are only read on explicit request (`src/source.mjs`, `src/index.js`).

### Tests

- Added `test/source-locator.test.mjs` (8 tests covering `where`, `viaQuote` + summary-ranking oracle + 1500-note recall benchmark, `limit` boundaries, and `mneme_source` with synthetic `.jsonl.zstd` sessions and zstd-unavailable fallback). 62 tests in total.

## [0.3.0] - 2026-12-18 (pre-release)

### Added

- Recall observability (`mneme_recall`): returns `{ results, meta }` with `terms`, `activeTotal`, `matched`, and `folded`, plus an explicit `message` (`未命中（库内可检索 N 条，已搜 topic/body）`) instead of an empty array when nothing matches (`src/store.mjs`, `src/index.js`).
- Display-layer deduplication for recall: same-kind notes with identical normalized topic or body bigram Jaccard similarity ≥ 0.6 collapse to the newest representative with `similar` and `foldedIds` without mutating the database; folded IDs are also added to `e.recalled` so `mneme_correct` / `mneme_expire` still work on them in the same turn (`src/store.mjs`, `src/index.js`).
- Time sense on recall: optional `include_history` (`"true"` / `"false"`) parameter on `mneme_recall` and `includeExpired` option on `search()`; `ageDays` on every item; `history: true` and `expiredDays` on expired items; `meta.historyHint` when default recall sees related expired notes; `pendingCheck: true` and `note` on past-dated plan notes without rewriting stored text; recency tie-breaking and decay ranking for expired and pending-check items (`src/store.mjs`, `src/index.js`).
- Deterministic memory catalog appended to `profiles.snapshot` (≤ 200 UTF-8 bytes, cached by topic-set hash, zero LLM calls) without changing existing section budgets or outputs (`src/profiles.mjs`).
- Opt-in `autoRecall` option (default `false`): keyword/regex topic trigger covering identity, origin, relationship, and preference topics, injecting at most 3 active notes (≤ 340 UTF-8 bytes) via `agent/pre-step` without touching `mneme:current` or triggering `RuntimeContextProjection` rewrites (`src/index.js`).
- Deterministic tidy suggestions table `tidy_suggestions` (`CREATE TABLE IF NOT EXISTS`) producing `merge` suggestions via representative-based clustering (notes processed newest-first; each member must match the group's newest representative without bridging or merging existing groups; max 5 notes per group), marking overlapping older `pending` suggestions as `superseded` with `superseded_by`, and distinguishing `basis: "similar"` (body similarity ≥ 0.6, likely duplicates) from `basis: "sameTopic"` (same topic with lower body similarity, possibly revisions or different facets requiring manual review). Scheduled asynchronously via the local queue at most once per UTC day when enabled, without modifying `notes` or calling an LLM, exposed via read-only `GET /api/mneme/suggestions` (supports `state` and `basis` filters) (`src/store.mjs`, `src/management.mjs`, `src/index.js`).
- Read-only management endpoints `GET /api/mneme/catalog` and in-memory `GET /api/mneme/recalls` (ring buffer of up to 50 recent recalls without note body text) (`src/management.mjs`, `src/index.js`).

### Changed

- `tool()` now supports optional string parameters while preserving strict required/unknown-key validation for all existing tools (`src/index.js`).
- Write, review, citation, sensitivity, per-turn limit, and IM trust boundaries are unchanged.

### Tests

- Added synthetic fixture (`test/fixtures/synthetic.mjs`) and 21 read-side tests (`test/read-side.test.mjs`) plus `autoRecall` option validation (`test/options.test.mjs`); updated two `mneme_recall` assertions in `test/security.test.mjs` for the `{ results, meta }` shape. 54 tests in total.

### Upgrade notes

- `mneme_recall` now returns `{ results, meta }` instead of a bare array. Anything that parsed the old array must read `.results`.
- The new `tidy_suggestions` table and a `tidy:state` settings key are created automatically (`IF NOT EXISTS`); older versions ignore them, so downgrading is safe.
- `autoRecall` is off by default; enable it explicitly in the plugin config.

## [0.2.1] - 2026-12-17 (pre-release)

### Fixed

- DSH 0.3 compatibility: the `/api/mneme` management routes called `connection.admit(req)`, which DSH 0.3 refuses for plugins that did not declare the dependency (`cannot get property "connection.authentication" without inject`). Every settings-page request therefore returned HTTP 500 and the page showed a read failure. The route now uses the Peer that the web server has already authenticated and passes to the handler, and still requires an owner Peer plus the `X-Mneme` header. `connection.admit` is kept only as a fallback for hosts that pass no Peer (`src/index.js`).

### Tests

- Added `test/peer.test.mjs` (2 tests): an owner Peer is accepted while `admit()` throws; a non-owner Peer and a missing `X-Mneme` header are refused with 403. 23 tests in total.

### Documentation

- README compatibility table now lists DSH `0.3.0-rc.3` (use 0.2.1 or newer).

## [0.2.0] - 2026-12-17 (pre-release)

### Added

- `sensitiveMode` (`strict` default | `relaxed`). Relaxed only blocks text that carries a credential-looking value (for example `password: <value>`, bearer tokens, private-key blocks, provider keys, long random strings, phone numbers, 16+ digit numbers). It no longer blocks the bare words "password", "token" etc., e-mail addresses or IPs (`src/store.mjs`).
- `evidenceMode` (`strict` default | `relaxed`). Relaxed only rejects code fences and the literal markers 三方引用 / 代码块 as evidence; quotes, links and single backticks are accepted. The 500-character limit still applies (`src/index.js`).
- `assistantAliases`: up to 8 extra names that count as addressing the assistant when detecting directed feedback.
- `providerOptions`: per-provider extra request options for background calls, for example `{ "openai-codex": { "reasoningEffort": "low" } }`. Plain values only; core request fields such as `model` and `messages` are refused.
- `trustAllImSessions` (default `false`): trust every IM session instead of an allowlist. `excludedSessions` still takes precedence, so list group chats there. See the Privacy & Safety section before enabling.

### Changed

- Documented how to raise `dailyLimit` (code comment, configuration table and a short FAQ). When the daily limit is reached, further background jobs are deferred to the next UTC day; nothing is lost and main chat is unaffected.
- All defaults keep the previous, stricter behaviour; the new options are opt-in.

### Tests

- Added seven offline tests for the new options (`test/options.test.mjs`); 21 tests in total.

### Documentation

- Rewrote both READMEs in a livelier tone: reorganized sections, added a "Try It in 10 Seconds" quick start, and moved configuration, session tools and the management API into a collapsible "Technical Reference".
- Tightened wording so it matches the privacy notice: revoking a note hides it from recall and blocks ordinary re-writes of the same topic, it is not physical deletion. Restored "endorsed by" in the non-affiliation notice.

## [0.1.1] - 2026-12-17 (pre-release)

### Changed

- Tool rejections now state the specific reason instead of the single generic message "未写入：核对原话、类型、长度和记忆编号。". Reasons now reported: the quote is not a verbatim substring of the owner's current message (punctuation and kaomoji included); the per-turn limit of 4 submissions is reached; `body` is over 450 characters or `topic` over 80; the quote is empty, over 480 characters, or contains sensitive content; the current message cannot serve as evidence; `id` was not recalled in this turn; a correction message contains negation, hypothetical or question wording; the note did not pass review (for example a duplicate). Validation rules are unchanged; only the message text differs (`src/index.js`). Every new message still starts with "未写入：", so callers that match that prefix keep working.

### Tests

- Added two offline tests for the new rejection reasons (`test/reasons.test.mjs`); 14 tests in total.

### Documentation

- Added a Compatibility table to both READMEs (Node.js engines; DSH 0.2.2-rc.5 noted as the author build version, open-source build unverified on a DSH instance; 0.3.x untested).

## [0.1.0] - 2026-12-16 (pre-release)

### Added

- SQLite-backed long-term memory store (`node:sqlite`, zero npm dependencies) with five categories, revision history, same-topic revocation blocks, 14-day expiration for recent notes, and keyword search (`src/store.mjs`).
- Four session tools with `mneme_` prefix: `mneme_submit`, `mneme_recall`, `mneme_correct`, and `mneme_expire` (`src/index.js`).
- Profile compilation with input digest checks and configurable UTF-8 byte budget (400–2000 bytes, default 1800) (`src/profiles.mjs`).
- Persistent background job queue with failure classification, exponential backoff (5 minutes to 6 hours), `maxAttempts` payload clearing, and UTC `dailyLimit`; background processing is disabled by default (`src/queue.mjs`).
- Owner-gated management HTTP API (`/api/mneme`, requiring `X-Mneme: 1` and `expectedVersion` for mutations) and DSH Web settings UI (`src/management.mjs`, `src/client.js`).
- Single-user trust boundary enforcement (owner principal check, IM sessions denied by default, explicit allowlist/exclusions) and best-effort sensitive-field filtering.
- Standalone in-memory example (`examples/minimal.mjs`), core unit tests (`test/mneme.test.mjs`), and simulated host security tests (`test/security.test.mjs`).
- Bilingual documentation (`README.md`, `README.zh-CN.md`).
- GitHub Actions workflow that runs the offline tests and the minimal example on Node.js 24 (`.github/workflows/test.yml`).
- Documentation: banner, synthetic-data screenshots (from the static UI prototype) and an architecture diagram in the README.

### Changed

- The default `assistantName` is now `"Assistant"` (it was a Chinese placeholder). The `助手` category key is unchanged.
