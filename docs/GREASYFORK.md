# CaseLedger

A single-file, local-only userscript for the signed-in [myUSCIS account page](https://my.uscis.gov/account/applicant). Track case updates, reported office changes, notices, evidence requests, appointments, and document revisions directly in your browser.

> **Disclaimer:** CaseLedger is an unofficial, independent project and is not affiliated with, endorsed by, or sponsored by USCIS, DHS, or the upstream CaseLens project. Use at your own risk, and always rely on your official USCIS notices and `my.uscis.gov` for authoritative case details.

![CaseLedger showing a synthetic case and its notices](https://raw.githubusercontent.com/yicheny0580/caseledger-uscis/main/docs/screenshots/case.png)

*Synthetic sample data. See the [User Guide screenshots](https://github.com/yicheny0580/caseledger-uscis/blob/main/docs/USAGE.md#screenshots) for dark mode, mobile, timeline, office history, and settings views.*

## Highlights

- **One view for every case:** Surfaces upcoming appointments, action items, evidence deadlines, status updates, and document history in one panel.
- **100% local to your browser:** Uses your existing signed-in `my.uscis.gov` session with `@grant none` and zero external runtime requests—no external server, no password prompt, and no tracking.
- **Spots quiet changes:** Tracks case update timestamps, reported office changes, and document metadata revisions over time in browser `IndexedDB`.
- **Built for privacy:** Includes one-click Privacy mode for screenshots, sanitized timeline sharing (with UTC and US time zones), and full local erasure.

## Getting started

1. Click **Install this script** above in your userscript manager (Violentmonkey, Tampermonkey, or Safari Userscripts).
   - Before confirming, verify it only matches `https://my.uscis.gov/account*` and requests `@grant none`.
   - If you previously used upstream CaseLens, disable it first to avoid duplicate overlays or `Alt+U` shortcut conflicts.
2. **Chrome users — allow user scripts:** Recent Chrome versions block userscripts by default. Open `chrome://extensions`, click **Details** on your userscript manager, and turn on **Allow user scripts**—otherwise the script silently never runs.
3. Sign in at [my.uscis.gov/account/applicant](https://my.uscis.gov/account/applicant), then click **CaseLedger** or press **Alt+U** (**Esc** closes the panel).
   - Visible receipts are discovered automatically by default. Use **Add case** only for receipts belonging to your own signed-in account.

## Privacy & reporting issues

- **Never post real receipt numbers, raw USCIS responses, personal information, or screenshots of real cases** in Greasy Fork comments/feedback or public GitHub issues.
- Report bugs or feature requests on [GitHub Issues](https://github.com/yicheny0580/caseledger-uscis/issues).
- Report suspected security or privacy vulnerabilities privately via [GitHub Security Advisories](https://github.com/yicheny0580/caseledger-uscis/security/advisories/new).

## Source code & documentation

CaseLedger is built reproducibly from unminified TypeScript source with bundled dependencies (`preact`, `dexie`, `zod`) included unminified for full inspection.

- [Source Repository](https://github.com/yicheny0580/caseledger-uscis)
- [User Guide](https://github.com/yicheny0580/caseledger-uscis/blob/main/docs/USAGE.md) — views, controls, shortcuts, troubleshooting, screenshots
- [Privacy & Storage](https://github.com/yicheny0580/caseledger-uscis/blob/main/docs/PRIVACY.md) — network activity, local storage, deletion
- [Security](https://github.com/yicheny0580/caseledger-uscis/blob/main/SECURITY.md) — trust boundaries & private reporting
- [Data Sources & Schema](https://github.com/yicheny0580/caseledger-uscis/blob/main/docs/API-SCHEMA.md) — USCIS endpoints & timeline rules
- [Changelog](https://github.com/yicheny0580/caseledger-uscis/blob/main/CHANGELOG.md)

## Attribution & license

CaseLedger is an independent project originally forked from Eric Qiu's [CaseLens](https://github.com/itsericqiu/uscis-caselens) (MIT) and rebuilt as a TypeScript/Preact userscript.

- Original CaseLedger contributions are licensed under [MITNC-1.0](https://github.com/yicheny0580/caseledger-uscis/blob/main/LICENSE) (`LicenseRef-MITNC-1.0`).
- Upstream CaseLens portions retain Eric Qiu's [MIT license](https://github.com/yicheny0580/caseledger-uscis/blob/main/LICENSE.upstream).
- Bundled dependencies (`preact`, `dexie`, `zod`) retain their own licenses, all embedded in the userscript footer.
