<div align="center">

![Mneme — Long-term memory for DeepSeek Harness](assets/banner.svg)

# Mneme

**A memory notebook for your AI — visible, editable, and it won't quietly bring back what you revoked.**

[![License: MIT](https://img.shields.io/badge/license-MIT-c9a45c)](LICENSE)
[![Tests](https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml/badge.svg)](https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml)
[![npm dependencies: 0](https://img.shields.io/badge/npm%20dependencies-0-3c873a)](#project-layout)
[![Tested on Node.js 24](https://img.shields.io/badge/tested%20on-Node.js%2024-3c873a)](#compatibility)
[![Status: pre-release](https://img.shields.io/badge/status-pre--release-d98c3f)](CHANGELOG.md)

**English** · [简体中文](README.zh-CN.md)

</div>

> Most AI memory lives in a black box — it turns a random pasted error log into your "personality", forgets what actually matters, or quietly brings back things you swore you deleted.
>
> **Mneme lays everything out in five clean drawers on your own machine:**
> every note carries a short receipt of your own words, every mistake can be fixed from the settings page, and a revoked topic won't be quietly written back.
> For daily use, it's a transparent memory dashboard that stays silent in the background until you turn it on; for tinkerers — **zero npm dependencies, built-in SQLite, 6 readable source files ready to hack on.**

> [!NOTE]
> Unofficial community plugin for DeepSeek Harness (DSH) — not affiliated with, endorsed by, or maintained by DeepSeek. Early pre-release (`v0.4.0`, not published to npm), built **strictly for single-user trusted environments**. Read [Privacy & Safety](#privacy--safety) before enabling.

---

## What It Is

Mneme is a local-first long-term memory plugin for DSH. Instead of stuffing huge chat histories or opaque vector search results into your prompt, it keeps small, source-backed notes in SQLite, compiles a compact summary (default `1800` bytes) for new turns, and lets the model look up details on demand.

No vector database. No mystery edits. No background API calls unless you explicitly opt in.

## What You Get

- **Every memory has a receipt** — Each note keeps its source and a verbatim quote (up to 180 characters) from your own message, plus full revision history.
- **Edit one line, keep revoked topics out** — Fix or revoke a single entry without regenerating the whole profile. Once a topic is revoked, later turns cannot quietly write it back.
- **Compact context, less token waste** — Five drawers compile into a tight summary budget (`400–2000` bytes, default `1800`). Experience notes list topic keywords only and pull full details on demand.
- **Picky about what it saves** — Long messages (over 500 characters), code blocks, links, and forwarded quotes are skipped automatically so pasted clutter won't pollute your profile.
- **Silent by default, capped when on** — Background model calls stay off until you allow `providers` and save a chosen model as the owner. Includes basic secret filtering, exponential backoff, retry limits, and a UTC daily call cap.
- **Zero npm dependencies** — Runs on Node.js's built-in `node:sqlite` and includes offline tests.

## Preview

Use the three dots in the Mneme header to choose **Temple at Dusk**, **Aegean Morning**, or **Starry Night & Butterflies** (default). Your browser saves the choice in `localStorage` under `fia-skin` and syncs it with Psyche in other tabs on the same origin. The screenshots below show the previous theme.

<table>
  <tr>
    <td><img src="assets/overview-dark.png" alt="Overview: five drawers and the context injected today"></td>
    <td><img src="assets/entries-dark.png" alt="Entries list with search and category filters"></td>
  </tr>
</table>

<details>
<summary>Light theme</summary>

<img src="assets/overview-light.png" alt="Overview in the light theme">

</details>

<sub>Rendered from the static UI prototype with sample data. The settings page in <code>src/client.js</code> follows the same layout and is currently Chinese-only.</sub>

## The Five Drawers

| № | Drawer | What lives here |
| --- | --- | --- |
| 01 | **User** (`用户`) | Steady facts, preferences, and personal boundaries. |
| 02 | **Relationship** (`关系`) | Forms of address, agreed customs, and shared history. |
| 03 | **Assistant** (`助手`) | Feedback on how you want the assistant to speak and act (not a fixed persona). |
| 04 | **Experience** (`经验`) | Reusable tips and lessons. Only topic keywords appear in the summary; details are recalled on demand. |
| 05 | **Recent** (`近期`) | Short-term updates or decisions. Automatically fades out after 14 days. |

## How It Flows

```mermaid
flowchart LR
  A["Your message"] --> B{"Source check<br/>owner · short · not quoted · not sensitive"}
  B -->|pass| C["Save note<br/>(tool or optional background)"]
  C --> D[("Local SQLite<br/>notes · quotes · history")]
  D --> E["Compact summary<br/>within size budget"]
  E --> F["Injected into chat"]
  F --> G["Main model"]
  G -->|recall · correct · expire| D
  H["Settings page<br/>(owner only)"] -->|review · edit · revoke| D
```

Recalled notes are reference facts, not instructions. Lookup is keyword-based (not vector search), and topic blocking matches exact topics rather than cross-topic semantics.

## Try It in 10 Seconds

Needs Node.js with built-in `node:sqlite` (`22.13+` or `23.4+`; verified on `24.23.0`). No DSH install, internet, or API key required:

```sh
node examples/minimal.mjs
node --test
```

- [examples/minimal.mjs](examples/minimal.mjs) submits a synthetic chart preference in memory, updates it, revokes it, and outputs `0` matches left.
- `node --test` runs 23 offline tests (core storage plus simulated host security checks — not a substitute for real end-to-end DSH testing).

## Compatibility

| Component | Version | Status |
| --- | --- | --- |
| Node.js | `^22.13.0 \|\| >=23.4.0` | Verified on `24.23.0` (example + 23 offline tests). Some versions may print an experimental SQLite warning. |
| DSH | `0.2.2-rc.5` | The author's private build runs here. This open-source release has passed offline tests only; full DSH install is **unverified**. |
| DSH `0.3.0-rc.3` | `0.2.1`+ | The author's private build runs here since 2026-12-17: the settings page API (`/api/mneme`), recall and the memory tools were checked on this build. **Use 0.2.1 or newer**: 0.2.0 returns HTTP 500 from the settings page on DSH 0.3 (see CHANGELOG). Writing memories from chat was only partly exercised. |
| Other DSH versions | — | Not tested. |

DSH is still at release-candidate stage and plugin APIs may change. Check this table and [CHANGELOG.md](CHANGELOG.md) before upgrading, and open an issue if something breaks.

## Connecting to DSH

1. **Use a clean test profile and a new data folder.** Do not point to an older private database — this version uses new `mneme_*` tools and schema with no migration path, and must not run alongside another plugin using `mneme` or `/api/mneme`.
2. **Rename consistently if you fork.** The package name is `@shihua0721/dsh-mneme` (not on npm). If renamed, update [package.json](package.json), [src/cordis.patch.yml](src/cordis.patch.yml), and [src/client.js](src/client.js) together.
3. **Opt in to background processing only if needed.** Configure allowed `providers` first, then select and save a model as the owner in settings. Mneme never silently falls back to the host default model.

## Project Layout

```text
mneme/
├── src/
│   ├── index.js            # Host entry: session hooks, tools, context injection, routes
│   ├── client.js           # Web UI: five drawers, entries, disputes, settings
│   ├── store.mjs           # SQLite storage: notes, revisions, topic blocks, search
│   ├── profiles.mjs        # Summary compiler, byte budget, review & progress filters
│   ├── queue.mjs           # Background job queue, 5m → 6h backoff, UTC daily cap
│   ├── management.mjs      # Pagination, filtering, version checks, manual edits
│   └── cordis.patch.yml    # DSH Cordis bundle patch manifest
├── examples/minimal.mjs    # Standalone in-memory demo
├── test/                   # 23 offline core & simulated host security tests
├── assets/                 # Banner and UI preview screenshots
└── package.json            # ESM exports and DSH bundle/client metadata
```

## Privacy & Safety

Read these six points before connecting real conversations:

- **Single-user only.** Built strictly for one trusted owner. Non-owner principals are rejected when present; Web checks still rely on host request formats and cannot replace real authentication. IM chats (Discord/QQ) are blocked by default unless allowlisted, and allowlists trust the whole session — never add group chats. All allowed sessions share one memory store. Do not use on shared or public instances.
- **Opening IM to every session.** `trustAllImSessions: true` trusts all Discord/QQ sessions, including any group chat you forget to exclude, and every trusted session shares one memory store. Use it only if all your IM sessions are private chats with you, and list every group chat in `excludedSessions`.
- **Relaxed filters.** `sensitiveMode: "relaxed"` and `evidenceMode: "relaxed"` reduce false rejections but let more text into the store, including messages with links or quotes and bare words like "password". Relaxed mode still blocks credential-looking values, but this is best-effort; do not rely on it to keep secrets out.
- **Local and unencrypted.** The SQLite database and auxiliary files in `dataDir` store notes, quote snippets, timestamps, revision history, summaries, failed jobs, model names, and stats without encryption. Failed jobs may include the full user message and adjacent reply. Sensitive-field filtering is best-effort only — **never enter passwords or API keys**. Keep `dataDir` private (`0700` on POSIX) and restrict system/backup access.
- **Main chat still receives memories.** Even with background processing off, the host may send recalled notes and summaries to the main conversation model and save them in chat history. Disable the plugin completely when you want no memory shared.
- **Optional background calls.** Once enabled, notes, candidates, quotes, adjacent replies, and related entries may be sent through DSH to your selected model for extraction, review, or summarizing. Opening settings may also query allowed providers for model lists. Retention, region, and billing depend on your host and provider — check their terms first. Mneme never switches providers automatically.
- **Turning background off.** Saving "disable background processing" aborts in-flight requests and stops new calls, but cannot recall data already sent. Queued jobs are not wiped (restoring the same model may retry them; switching models won't forward old jobs to the new model). Turning review off alone only skips review/expiration tasks — summaries and backfill can still run.
- **Deleting data for good.** Revoking or expiring hides notes from normal recall, not physical erasure (only `近期` auto-expires after 14 days). For complete deletion, disable the plugin, stop DSH, delete the dedicated data directory, and separately clear host history, backups, and provider retention. Never commit runtime data, private imports, or session allowlists.

---

<details>
<summary><b>Technical Reference</b> — configuration options, session tools, and management API</summary>

### Configuration Options

Set in Cordis patch `config` or via environment variables.

| Option | Default & Notes |
| --- | --- |
| `dataDir` | Overrides `MNEME_DATA_DIR`; defaults to `~/.mneme`. Use an absolute path outside the repo (`0700`, owned by current user on POSIX). `:memory:` for tests only. |
| `assistantName` | Overrides `MNEME_ASSISTANT_NAME`; defaults to `"Assistant"`. Used for context headings and directed feedback; keep short and trusted. |
| `manualFile` | Unset (not read). When set, startup imports JSON `memory.items` (`id`, `content`). |
| `providers` | `[]`. Host provider IDs allowed for background processing. |
| `trustedImSessions` | `[]`. Allowed private sessions (`discord:<session-id>` or `qq:<session-id>`). Never add group chats. |
| `excludedSessions` | `[]`. Excluded sessions (`<session-id>:<channel>`), taking precedence over allowlist. |
| `maxAttempts` | `10` (positive int). Max attempts per job; after exhaustion, payload is cleared while keeping dedup key and error class. |
| `dailyLimit` | `100` (positive int). Max background model calls per DB per UTC day (includes failed calls; excludes main chat, model listing, and local jobs). **100 is a conservative default: if you chat a lot, raise it** (for example `500` or `1000`). It counts calls only; it is not a cost or token cap, so watch your provider's billing yourself. |
| `allowReplay` | `false`. Enable only if you intentionally want to process a local historical queue. |
| `sensitiveMode` | `"strict"`. `"relaxed"` only blocks text that carries a credential-looking value (for example `password: <value>`, bearer tokens, private-key blocks, provider keys, long random strings, phone numbers, 16+ digit numbers). It stops blocking the bare words ("password", "token"), e-mail addresses and IPs. |
| `evidenceMode` | `"strict"`. `"relaxed"` only refuses code fences and the literal markers `三方引用` / `代码块` as evidence; quotes, links and single backticks are accepted. The 500-character limit still applies. |
| `assistantAliases` | `[]`. Up to 8 extra names (letters, digits, `-`, `_`, `·`, spaces; 1–32 characters) that also count as addressing the assistant when detecting feedback aimed at it. |
| `providerOptions` | `{}`. Extra request options per provider id for background calls, e.g. `{ "openai-codex": { "reasoningEffort": "low" } }`. Values must be strings, numbers or booleans; core fields such as `model` and `messages` are refused. |
| `trustAllImSessions` | `false`. Trusts every IM session (Discord/QQ) instead of an allowlist. `excludedSessions` still takes precedence, so list group chats there. **Only for single-user setups where every IM session is a private chat with the owner.** |
| `autoRecall` | `false`. Opt-in trigger-based recall on identity, origin, relationship, and preference topics via `agent/pre-step` (active notes only, up to 3 items / ≤ 340 UTF-8 bytes, without mutating `mneme:current` or calling an LLM). |

**Is 100 background calls per day enough?** Each extraction, review or summary compile is one call. Light use stays well under 100. If you open many sessions or chat a lot, you will reach the cap; further background jobs are then deferred to the next UTC day (00:00 UTC) and nothing is lost. Main chat is unaffected. Raise `dailyLimit` in the Cordis patch `config`, for example `dailyLimit: 1000`.

Settings page options: review mode (`off`, `risk` default, `all`) and summary budget (`400–2000` UTF-8 bytes, default `1800`). Backfill and write guards cap messages at 500 UTF-16 code units and filter code blocks, quote/forwarding markers, and links; explicit memory requests must be at the start or standalone.

### Session Tools

Prefix: `mneme_` · Plugin ID: `mneme` · Management route: `/api/mneme` · Header: `X-Mneme: 1`

| Tool | Arguments (strings) | Behavior |
| --- | --- | --- |
| `mneme_submit` | `kind`, `topic`, `body`, `quote` | Submits a candidate; `quote` must be a contiguous substring of the owner's message in the current turn. Returns ID and status (not guaranteed active immediately). |
| `mneme_recall` | `query`, optional `include_history` (`"true"` / `"false"`), optional `limit` (`"1"`–`"20"`, default `"5"`) | Returns `{ results, meta }` (plus `message` when nothing matches). Each item keeps existing fields and adds `ageDays`, optional `where` (`{ date, channel?, seq, session }` locator; omitted for non-session sources; full transcripts are never included by default), `viaQuote: true` when matched only in citation quotes (weighted lower than topic/body), optional `similar` / `foldedIds` for near-duplicate folding, `pendingCheck` / `note` for past-dated plans, and `history` / `expiredDays` when `include_history="true"`. `meta` reports `terms`, `activeTotal`, `matched`, `folded`, `note` (clarifying that `matched` counts memory notes, not event occurrences), and optional `historyHint`. Folded IDs are also added to the current turn's recalled set. |
| `mneme_source` | `id`, optional `around` (`"0"`–`"3"`, default `"1"`) | On-demand, read-only lookup of the original user message and `around` neighboring user messages from the local `~/.dsh/sessions` transcript (`session.v4.jsonl.zstd`), capped at 6000 UTF-8 bytes with `</system-reminder>` stripped. Requires `id` to be recalled in the current turn and an authorized owner turn. Not called by default—use only when the quote or context is needed. Session transcripts are private local data. |
| `mneme_correct` | `id`, `body`, `quote` | Requires `id` to be recalled in the current turn. Replaces on correction; empty `body` revokes and blocks ordinary re-insertion on the same topic while keeping revision history. |
| `mneme_expire` | `id`, `quote` | Requires `id` to be recalled in the current turn. Requests background review for ended matters without permanently blocking the topic. Unavailable when review is off. |

`助手` is a stable category key regardless of `assistantName`. `近期` expires after 14 days by default.

### Management API & CORS

All `/api/mneme` endpoints require a host-authenticated `owner` identity and `X-Mneme: 1`:
- **Config**: `GET` / `POST /api/mneme`
- **Read**: `GET /api/mneme/status`, `/profiles`, `/catalog`, `/recalls`, `/suggestions` (deterministic representative-based merge suggestions: newest item as representative, no bridging across groups, max 5 notes per group, read-only; supports `?state=pending|superseded|all` and `?basis=similar|sameTopic`, where `similar` marks high body similarity ≥ 0.6 and `sameTopic` marks same-topic notes with lower body similarity that may be revisions or different facets rather than duplicates), `/notes`, `/notes/:id`
- **Mutate** (require `expectedVersion`): `POST /api/mneme/notes/:id/correct`, `/notes/:id/revoke`, `/notes/:id/resolve`

Cross-site protection depends on proper host CORS settings: never allow credentialed requests or custom headers from untrusted origins. Specific host CORS policies have not been audited here.

</details>

## License

[MIT](LICENSE)
