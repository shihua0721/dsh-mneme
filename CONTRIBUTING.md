# Contributing

Thank you for your interest in Mneme. This repository is currently a v0.1.1 pre-release with zero npm dependencies.

## Local Development

Requires Node.js with built-in `node:sqlite` (`^22.13.0 || >=23.4.0`).

```sh
node examples/minimal.mjs
node --test
```

All tests run in memory and do not require network access, local data directories, or a model subscription.

## Guidelines

- **Keep it zero-dependency**: Rely on standard Node.js built-ins and host-provided DSH interfaces.
- **Preserve safe-by-default behavior**: Background model processing must stay disabled by default, IM sessions must stay denied by default, and management endpoints must remain owner-only.
- **Test security boundaries**: Changes to source validation, tool permissions, sensitive-field filtering, or queue limits should include tests in `test/mneme.test.mjs` or `test/security.test.mjs`.
- **Never commit private data**: Do not commit runtime SQLite files, personal memory exports, session allowlists, credentials, or real user identifiers.
- **Keep scope honest**: Document limitations clearly; do not claim features or host compatibility that have not been verified.
