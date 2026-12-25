# Security

Report suspected vulnerabilities privately through [GitHub Security Advisories](https://github.com/yicheny0580/caseledger-uscis/security/advisories/new) when enabled, or contact the maintainer privately. Never include real receipt numbers, raw USCIS responses, screenshots, credentials, or session data in reports.

## Trust boundaries

- **Execution scope:** CaseLedger runs as a single userscript with `@grant none` and `@noframes` on `https://my.uscis.gov/account*`. It uses your browser's existing signed-in session for read-only same-origin GET requests to [undocumented account endpoints](docs/API-SCHEMA.md) and never collects login credentials.
- **Host & browser trust:** The browser profile, host page, other scripts with origin access, and userscript manager are trusted. Shadow DOM isolates styles only—it is not a security boundary. Use a dedicated browser profile, review manager permissions, and verify release `SHA256SUMS`.
- **Fail-closed parsing & rendering:** HTTP redirects, HTML login pages, and invalid session probes fail closed and unmount the panel. Responses are validated at runtime with Zod, and receipt identifiers are checked before committing. All remote text renders through escaped text nodes—response HTML is never injected into the DOM, and document download URLs are never constructed from opaque IDs.
- **Transactional writes:** Refresh commits verify inside a single IndexedDB transaction that the saved case still matches its original identity and active request ticket before updating case data and the change journal.

See [Privacy and storage](docs/PRIVACY.md) for data retention, shared-profile limitations, and erasure details.
