# Security

Report suspected vulnerabilities privately through [GitHub security advisories](https://github.com/yicheny0580/uscis-caselens/security/advisories/new) when enabled. If unavailable, contact the maintainer privately. Never attach production receipts, responses, screenshots, credentials or session data.

## Trust boundaries

- One bundled userscript, `@grant none`, `@noframes`, account origin and path only. The script relies on the host login and does not manage secrets. Claims about access are limited to the user’s own session. Account interfaces are undocumented and subject to the [USCIS account terms](https://myaccount.uscis.gov/legal-terms).
- The browser profile, host page, other scripts with origin access and userscript manager are trusted. Shadow DOM isolates styles. It offers no security boundary. Use a private profile, review manager permissions and verify release checksums.
- HTTP redirects, login pages and invalid session probes fail closed. Case values are parsed at runtime. Identifiers are validated and matched before committing. Render all remote text through escaped text nodes. Never attach response HTML to the DOM or build document download links from opaque IDs.
- Commit a refresh only if the saved row still has its original identity and current request ticket. Case data and journal changes share an IndexedDB transaction.
- No v1 migration. See [retention, shared-profile limitations and erasure](docs/PRIVACY.md). Only v2 receives fixes in this branch.
