# Changelog

All notable changes to this project will be documented in this file.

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
