# Security Policy

## Supported Versions

Mneme is currently a pre-release (`0.3.0`). Security fixes apply to the latest `main` branch.

## Security Model & Scope

Mneme is designed **strictly for single-user, trusted environments**. Key boundaries:

- **Authentication & CORS**: Management endpoints (`/api/mneme`) require a host-authenticated `owner` identity and `X-Mneme: 1`, and rely on the host's CORS configuration. Multi-user or public deployments are unsupported.
- **Background processing**: Disabled by default. No background model calls run until allowed `providers` are configured and the owner explicitly selects and saves a model.
- **Local storage**: SQLite databases and queue records in `dataDir` are not encrypted by this plugin. Use a private directory (e.g. mode `0700` on POSIX) outside the repository.
- **Sensitive-field filtering**: Built-in pattern filtering is best-effort and cannot guarantee complete redaction. Do not enter passwords, API keys, or other secrets.
- **Not physical erasure**: Revocation and expiration block normal recall, not physical deletion of prior records or host/provider logs.

## Reporting a Vulnerability

Please report security issues privately via GitHub Private Vulnerability Reporting (Security tab → Report a vulnerability) rather than opening a public issue.

Do not include real credentials, personal memory databases, or private session identifiers in any report. Provide minimal reproduction steps using synthetic data where possible.
