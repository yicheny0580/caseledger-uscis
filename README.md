# CaseLedger

[![Latest release](https://img.shields.io/github/v/release/yicheny0580/caseledger-uscis?label=release)](https://github.com/yicheny0580/caseledger-uscis/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/yicheny0580/caseledger-uscis/ci.yml?branch=main&label=CI)](https://github.com/yicheny0580/caseledger-uscis/actions/workflows/ci.yml)
[![Greasy Fork installs](https://img.shields.io/greasyfork/dt/612844?label=Greasy%20Fork%20installs)](https://greasyfork.org/en/scripts/612844-caseledger-unofficial-uscis-case-tracker)
[![License: MITNC-1.0](https://img.shields.io/badge/license-MITNC--1.0-blue)](LICENSE)
[![@grant none](https://img.shields.io/badge/%40grant-none-brightgreen)](docs/PRIVACY.md)

A single-file userscript for the signed-in [myUSCIS account page](https://my.uscis.gov/account/applicant). Track case updates, office changes, notices, evidence requests, appointments, and document revisions directly in your browser.

> **Disclaimer**
>
> CaseLedger is an unofficial, independent project and is not affiliated with, endorsed by, or sponsored by USCIS, DHS, or the upstream CaseLens project. Use at your own risk, and always rely on your official USCIS notices and `my.uscis.gov` for authoritative case details.

![CaseLedger showing a synthetic case and its notices](docs/screenshots/case.png)

*Synthetic sample data. See the [User Guide](docs/USAGE.md#screenshots) for dark mode, mobile, timeline, office history, and settings screenshots.*

## Highlights

- **One view for every case:** Surfaces upcoming appointments, action items, evidence deadlines, status updates, and document history in one panel.
- **100% local to your browser:** Uses your existing signed-in `my.uscis.gov` session—no external server, no password prompt, and no tracking.
- **Spots quiet changes:** Tracks case update timestamps, reported office changes, and document metadata revisions over time.
- **Built for privacy:** Includes a one-click Privacy mode for screenshots, sanitized timeline sharing (with UTC and US time zones), and full local erasure.

## Install

CaseLedger ships as a single unminified userscript (`caseledger.user.js`) via GitHub Releases and an auto-synced Greasy Fork listing.

1. **Install a userscript manager you trust.**
   - **Chrome / Edge / Firefox:** [Violentmonkey](https://violentmonkey.github.io/) (open source) or Tampermonkey
   - **Safari:** [Userscripts](https://github.com/quoid/userscripts) (open source)
   - *Tip:* If you previously used upstream CaseLens, disable it first to avoid duplicate overlays or `Alt+U` shortcut conflicts.
2. **Install CaseLedger (pick one source).**
   - **GitHub Releases (canonical, checksum-verifiable):** Open **[Install `caseledger.user.js`](https://github.com/yicheny0580/caseledger-uscis/releases/latest/download/caseledger.user.js)** for automatic updates directly from GitHub Releases. Visit [Releases](https://github.com/yicheny0580/caseledger-uscis/releases) for release notes and `SHA256SUMS`.
   - **Greasy Fork:** Install from **[CaseLedger on Greasy Fork](https://greasyfork.org/en/scripts/612844-caseledger-unofficial-uscis-case-tracker)** (auto-synced from the same verified release build; updates come from `update.greasyfork.org`).
   - Before confirming in your manager, verify it only matches `https://my.uscis.gov/account*`, requests `@grant none`, and updates from your chosen source (`yicheny0580/caseledger-uscis` or `update.greasyfork.org`).
3. **Chrome users — allow user scripts.**
   - Recent Chrome versions block userscripts by default. Open `chrome://extensions`, click **Details** on your userscript manager, and turn on **Allow user scripts**—otherwise the script silently never runs.
4. **Open myUSCIS.**
   - Sign in at [my.uscis.gov/account/applicant](https://my.uscis.gov/account/applicant), then click **CaseLedger** or press **Alt+U** (**Esc** closes the panel).
   - Visible receipts are discovered automatically by default. Use **Add case** only for receipts belonging to your own signed-in account.

## Documentation

| For users | For developers & auditors |
| --- | --- |
| [User Guide](docs/USAGE.md) — views, controls, shortcuts, troubleshooting, screenshots | [Security](SECURITY.md) — trust boundaries & private vulnerability reporting |
| [Privacy & Storage](docs/PRIVACY.md) — network activity, local storage, deletion | [Data Sources & Schema](docs/API-SCHEMA.md) — USCIS endpoints & timeline rules |
| [Changelog](CHANGELOG.md) — release history | [Contributing](CONTRIBUTING.md) — build from source & test suite |
| | [Publishing](docs/PUBLISHING.md) — GitHub Releases & Greasy Fork sync |

Want to build `dist/caseledger.user.js` from source instead of downloading a release? See [Contributing](CONTRIBUTING.md#quick-start).

## Attribution and license

CaseLedger is an independent project originally forked from Eric Qiu's [CaseLens](https://github.com/itsericqiu/uscis-caselens) (MIT) and rebuilt as a TypeScript/Preact userscript.

- Original CaseLedger contributions are licensed under [MITNC-1.0](LICENSE) (`LicenseRef-MITNC-1.0`).
- Upstream CaseLens portions (including the NIEM event code dictionary and initial API observations) retain Eric Qiu's [MIT license](LICENSE.upstream).
- Bundled dependencies (`preact`, `dexie`, `zod`) retain their own licenses.

All license notices are embedded in `caseledger.user.js`.
