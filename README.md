<p align="center">
  <img src="assets/banner.svg" alt="Mneme: long-term memory for DeepSeek Harness" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img alt="license: MIT" src="https://img.shields.io/badge/license-MIT-c9a45c"></a>
  <a href="https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml"><img alt="tests" src="https://github.com/shihua0721/dsh-mneme/actions/workflows/test.yml/badge.svg"></a>
  <img alt="npm dependencies: 0" src="https://img.shields.io/badge/npm%20dependencies-0-3c873a">
  <img alt="tested on Node.js 24" src="https://img.shields.io/badge/tested%20on-Node.js%2024-3c873a">
  <img alt="status: pre-release" src="https://img.shields.io/badge/status-pre--release-d98c3f">
</p>

<p align="center"><b>English</b> · <a href="README.zh-CN.md">简体中文</a></p>

A long-term memory plugin for DSH. It organizes source-attributed notes into five categories — user (`用户`), relationship (`关系`), assistant (`助手`), experience (`经验`), and recent (`近期`) — recalls details on demand, and injects compiled summaries into subsequent conversation context. Users can correct or revoke individual entries without asking the model to regenerate the entire profile.

> Mneme is an unofficial community plugin for DeepSeek Harness (DSH). It is not affiliated with, endorsed by, or maintained by DeepSeek.

This is an early pre-release (v0.1.1) and is not published to npm. No npm dependencies are required. The standalone example and tests use Node.js only; the full plugin requires DSH along with its host services and Web runtime.

**Read the [Privacy Notice](#privacy-notice) before enabling.** Intended strictly for single-user trusted environments. Background processing is disabled by default; the main conversation may still send recalled entries and compiled profiles to the host-selected model.

## Why Mneme

- **Memory you can audit.** Notes keep their source and a short verbatim quote (up to 180 characters) of the owner's message. Recall shows where a fact came from, and revisions are kept.
- **Memory you can fix.** Correct or revoke a single entry without regenerating the whole profile. A revoked topic cannot be silently written back by later runs.
- **Safe by default.** Background model processing stays off until you configure providers and pick a model. Single-user trust boundary, owner-only management API, best-effort sensitive-field filtering, retry limits and a daily call cap.
- **Small and dependency-free.** Built on Node's built-in `node:sqlite`. No npm dependencies, 14 offline tests.

## The five drawers

| № | Drawer | What it holds |
| --- | --- | --- |
| 01 | User (`用户`) | Stable facts, preferences and boundaries of the owner. |
| 02 | Relationship (`关系`) | Forms of address, agreed customs and shared history between the owner and the assistant. |
| 03 | Assistant (`助手`) | Interaction feedback: how the owner wants the assistant to speak and act. Not a fixed persona. |
| 04 | Experience (`经验`) | Verified, reusable know-how. The profile lists only topic keywords; details are recalled on demand. |
| 05 | Recent (`近期`) | Important recent situations or decisions. They fade out after 14 days. |

## How it works

```mermaid
flowchart LR
  A["Your message"] --> B{"Source check<br/>owner · short · not quoted · not sensitive"}
  B -->|pass| C["mneme_submit<br/>or optional background backfill"]
  C --> D[("SQLite<br/>notes · quotes · revisions")]
  D --> E["Compile five profiles<br/>within a byte budget"]
  E --> F["Injected context"]
  F --> G["Main model"]
  G -->|mneme_recall| D
  G -->|mneme_correct · mneme_expire| D
  H["Settings page<br/>(owner only)"] -->|review · correct · revoke| D
```

Recall is keyword-based, not vector search, and topic blocking is not semantic de-duplication.

## Screenshots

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

<sub>Rendered from the static UI prototype with synthetic example data. The settings page in `src/client.js` follows the same layout. The UI is currently Chinese-only.</sub>

## Compatibility

| Component | Version | Status |
| --- | --- | --- |
| Node.js | `^22.13.0 || >=23.4.0` | Declared in `package.json` `engines`. The offline tests and the standalone example were verified on Node.js 24.23.0. |
| DSH | 0.2.2-rc.5 | The author's own private build of this plugin runs on this DSH version. This open-source build has so far passed only the offline tests; a full install into a DSH instance has not been verified (unverified). |
| DSH 0.3.0-rc.3 and any other version | — | Not tested. |

DSH is still at release-candidate stage and its plugin interfaces may change. Check this table and the [CHANGELOG](CHANGELOG.md) before upgrading DSH, and open an issue if a version does not work.

## Try Locally First

Requires Node.js with built-in `node:sqlite`. Versions that do not require a flag are 22.x from 22.13 onward, or 23.4 and above; this release was verified on Node.js 24.23.0. Some versions may print an experimental SQLite warning. The host itself may require a newer Node.js version.

```sh
node examples/minimal.mjs
node --test
```

The [example](examples/minimal.mjs) submits a synthetic chart preference in memory, updates the color, revokes it, and outputs a final match count of `0`. The [core tests](test/mneme.test.mjs) also run strictly in memory without network access, home directory access, or a model subscription. There is also a [simulated host security test suite](test/security.test.mjs), which is not equivalent to real end-to-end DSH verification.

## Files and Interfaces

| File | Responsibility | Public Entry or Module Interface |
| --- | --- | --- |
| [src/index.js](src/index.js) | Listens to session events, identifies message sources, and registers tools, context injection, background tasks, and management routes. | `name`, `apply(ctx, options)`, `shouldBackfill` |
| [src/client.js](src/client.js) | Renders profiles, notes, disputes, and settings via the DSH client loader and host-provided React. | `./client`, injects into `settings.section` |
| [src/management.mjs](src/management.mjs) | Handles paginated filtering, version checks, detail views, and manual edits. | `management`, `readBody`, `version` |
| [src/profiles.mjs](src/profiles.mjs) | Determines when to recompile profiles from input digests and builds context within a UTF-8 byte budget. | `createProfiles`, review rules, and progress filters |
| [src/queue.mjs](src/queue.mjs) | Persists background jobs and classifies failures. Failures back off exponentially from 5 minutes up to 6 hours, triggered on the next `kick` once due. | `createQueue` → `add/kick/stats/close` |
| [src/store.mjs](src/store.mjs) | Manages notes, revisions, same-topic blocks, expiration, and keyword search using SQLite. | `open`, `source`, `sensitive`, `hash`, `kinds` |
| [src/cordis.patch.yml](src/cordis.patch.yml) | Declares the Cordis plugin patch entry and configuration object. | `./cordis.patch.yml` |
| [package.json](package.json) | Defines ESM entry points, subpath exports, host patch, and client loading conditions. | `exports`, `dsh.bundle`, `dsh.client` |

### Session Tools

Tools use the `mneme_` prefix (`mneme_submit`, `mneme_recall`, `mneme_correct`, `mneme_expire`), the plugin registers under `mneme`, the management route prefix is `/api/mneme`, and the required custom header is `X-Mneme`. This version is not compatible with tool names or database schemas from earlier private versions and provides no migration path. Do not enable it alongside another plugin using the same identifiers.

| Tool | Arguments (all strings) | Behavior |
| --- | --- | --- |
| `mneme_submit` | `kind`, `topic`, `body`, `quote` | Submits a candidate entry; `quote` must be a contiguous substring of the user's own message in the current turn. Returns an ID and status, which does not guarantee immediate activation. |
| `mneme_recall` | `query` | Returns active entries and available quotes matching the keywords, up to 5 entries by default. |
| `mneme_correct` | `id`, `body`, `quote` | Requires the ID to have been recalled in the current turn. Replaces the entry on explicit user correction; an empty `body` revokes it. The original topic is blocked from ordinary re-insertion while preserving the revision record. |
| `mneme_expire` | `id`, `quote` | Requires the ID to have been recalled in the current turn. Requests background review for matters that have clearly ended or no longer apply; unlike revocation, it does not permanently block the topic. Unavailable when review is disabled. |

Among the five categories, `助手` (assistant) is a stable category key that does not change with the display name. `近期` (recent) expires after 14 days by default. Recalled content is reference data, not instructions. Keyword lookup is not vector search, and topic blocking is not cross-topic semantic deduplication.

### Before Connecting to DSH

1. The package identifier is `@shihua0721/dsh-mneme` (not published to npm). It appears in [package.json](package.json), [src/cordis.patch.yml](src/cordis.patch.yml), and [src/client.js](src/client.js); if you fork and rename it, change all three consistently. For now, run the Node.js commands above directly.
2. Use an isolated test profile and a brand-new dedicated data directory. The host must provide events, tools, `systemPrompt`, `llm`, `connection`, `webServer`, and the Web settings slot. Installation against a specific DSH version has not yet been verified. Do not point to an old database; this version does not migrate private categories.
3. Configure options in the patch `config` or via environment variables. Connect to real sessions only if you accept the data flows described below.

| Option | Default & Description |
| --- | --- |
| `dataDir` | Takes precedence over `MNEME_DATA_DIR`; defaults to `.mneme` under the user's home directory. An absolute path outside the repository is recommended. On POSIX systems, it must be owned by the current user with no group or other permissions (0700 recommended). May be set to `:memory:` for testing only. |
| `assistantName` | Takes precedence over `MNEME_ASSISTANT_NAME`; defaults to `"Assistant"`. Used for context headings and directed feedback recognition; set a short, trusted name. |
| `manualFile` | Not read by default. Only when an explicit path is provided does startup attempt to import `memory.items` from JSON (each item containing `id` and `content`). |
| `providers` | Empty array by default. Array of host provider IDs permitted for background processing; include only providers whose terms and billing you have verified. |
| `trustedImSessions` | Empty array by default. Allows only listed private sessions in the format `discord:<session-id>` or `qq:<session-id>`; never add group chats. |
| `excludedSessions` | Empty array by default. Excludes sessions by `<session-id>:<channel>`, taking precedence over the allowlist; does not automatically read session files from older environments. |
| `maxAttempts` | Default `10` (positive integer). Maximum attempts per job (including the first). Once exhausted, the job payload is cleared while keeping the deduplication key and error classification; the same job is not automatically restarted. |
| `dailyLimit` | Default `100` (positive integer). Maximum background model calls per database per UTC day, including failed requests, excluding main conversation turns, model listing, and local jobs. When exhausted, jobs defer to the next UTC day without counting as failures. This is not a cost or token cap. |
| `allowReplay` | Default `false`. Set to `true` only if you genuinely need to process a local historical queue and understand its data scope. |

Enabling background processing requires two steps: first configure `providers`, then have the owner select a model and save it on the settings page. No model is preselected, and the plugin will not automatically fall back to the host's default model when none is selected. Review modes are `off`, `risk` (default), and `all`; the context budget is 400–2000 bytes (default 1800). Disabling review is a separate switch from disabling background processing entirely.

Backfill only processes short messages of at most 500 UTF-16 code units. Code blocks, common quotation and forwarding markers, links, and similar patterns are excluded; explicit memory requests must appear at the start or as a standalone sentence. Write tools similarly reject long text and obvious quotes. These rules may reject legitimate input and cannot detect all unmarked third-party text. State your own preferences in a single short standalone message.

### Management and Privacy Boundaries

Management endpoints require a host-authenticated `owner` identity and the `X-Mneme: 1` request header. The `/api/mneme` prefix itself supports `GET`/`POST` for configuration; `GET` subpaths include `/status`, `/profiles`, `/notes`, and `/notes/:id`. Mutations use `POST` on `/notes/:id/correct`, `/notes/:id/revoke`, or `/notes/:id/resolve` and require `expectedVersion`. Cross-site request protection depends on the host configuring CORS properly: do not allow credentialed requests or custom headers from untrusted origins. Specific host CORS policies have not been audited here.

### Privacy Notice

- **Scope of Use**: Suitable only for a dedicated single-user instance. Messages carrying an identifiable `principal` other than `owner` are rejected; when absent, Web messages are still checked against host event and request ID formats, which cannot replace real authentication. IM sessions are denied by default, and the allowlist trusts the session rather than individual participants. All permitted sessions share the same memory store. Do not enable on multi-user, public, or unidentified instances.
- **Local Collection and Storage**: The SQLite database and its auxiliary files in `dataDir` may store entries, verbatim quote snippets, source identifiers, timestamps, revision history, compiled summaries, failed jobs, model names, and statistics. Data is not encrypted by this plugin. Failed jobs may contain the full user message and adjacent assistant reply. Sensitive-field filtering does not guarantee complete redaction — do not enter secrets. Administrators should use a private directory and restrict system account and backup access.
- **Main Conversation**: Even when background processing is disabled, the host may still send tool recall results, existing summaries, and injected context to the main conversation model and store them in session history. Disabling background processing does not make the main conversation offline; disable the plugin entirely when memory is not desired.
- **Optional Background Processing**: When enabled, existing and newly submitted notes, candidates, quotes, adjacent replies, and related historical entries may be sent via DSH to the chosen model for extraction, review, or summarization. Once allowed providers are configured, opening the settings page may query them for model lists. Data retention, region, and billing depend on the host and provider. Verify authorization, terms of service, and pricing before enabling. The plugin never switches providers automatically.
- **Stopping and Retention**: Selecting "disable background processing" and saving aborts in-flight requests and stops new background model calls, but cannot recall data already sent. The queue is not cleared by doing so: restoring the original model may retry queued jobs; switching models will not forward old-route jobs to the new model, and they may back off until attempts are exhausted. Turning review off skips review and expiration requests while still allowing summary compilation and backfill.
- **Revocation and Deletion**: Revocation or expiration prevents an entry from appearing in normal recall, but is not physical erasure; history records, quotes, jobs, and copies may remain. No automatic cleanup is promised other than the expiration window on recent entries. For complete erasure, disable the plugin first, stop any host using that directory, verify and delete the dedicated data directory, and separately handle host history, backups, and provider-side retention. Never commit runtime data, private import files, or session allowlists to a repository.

## License

[MIT](LICENSE)
