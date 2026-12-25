# Security

## Reporting a vulnerability

Report suspected security or privacy issues privately through [GitHub Security Advisories](https://github.com/yicheny0580/caseledger-uscis/security/advisories/new) when enabled, or contact the maintainer privately.

Never include real receipt numbers, raw USCIS responses, screenshots of real cases, credentials, or session data in any report.

## Trust boundaries

- **Execution scope:** CaseLedger is a single userscript with `@grant none` and `@noframes`, scoped to `https://my.uscis.gov/account*`. It performs same-origin, read-only `GET` requests using the existing browser session and never handles credentials.
- **Trusted environment:** The browser profile, host page, other scripts with origin access, userscript manager, and install host (GitHub Releases or Greasy Fork) are inside the trust boundary. Shadow DOM isolates styles only and is not a security boundary. Use a dedicated browser profile, audit manager permissions, and verify GitHub Release `SHA256SUMS` *(Greasy Fork rewrites `@downloadURL`/`@updateURL` to its own update host, so its served file will differ in those header lines)*.
- **Fail-closed parsing and rendering:** Redirects, HTML login responses, and invalid session probes fail closed and unmount the panel. All payloads are validated at runtime with Zod and matched against the expected receipt before committing. Remote text is rendered exclusively via escaped text nodes—response HTML is never inserted into the DOM, and document download URLs are never synthesized from opaque IDs.
- **Transactional storage:** Refresh commits verify inside one IndexedDB transaction that the saved record still matches its original identity and active request ticket before writing updated case data and journal entries.

See [Privacy and storage](docs/PRIVACY.md) for data retention, shared-profile limits, and erasure behavior.
