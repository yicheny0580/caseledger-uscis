# Changelog

## 2.0.9

- Converted **Share timeline** into a floating popover overlay inside the panel with backdrop dismiss and `Escape` handling, preferred NIEM event descriptions over generic status titles across both the main timeline and share output, and sorted shared backdated API events by latest activity timestamp.
- Replaced browser-native `<select>` chrome with a CSP-safe custom chevron, symmetric padding, and a refined focus ring across the Share popover, Settings, and sidebar filter.
- Added a local live-reload preview sandbox (`npm run dev`) with synthetic myUSCIS fixtures and state simulators (office transfer, silent update, document revision, `503` outage, `403` restricted, and IndexedDB reset).
- Enforced Conventional Commits via a tracked `.githooks/commit-msg` hook and CI check, and automated structured GitHub Release notes with linked commits, highlights, checksums, and compare links.

## 2.0.8

- Added **Share timeline** on the **Timeline** tab: a neutral, non-sensitive plain-text preview and copy flow with **UTC** and US time zone switching (including API events, silent record updates, and reported office changes while omitting receipt numbers, names, filenames, free text, and opaque IDs).
- Retired the **Print & export** view and header button (and dropped unused `pdfjs-dist`).
- Fixed service center office badges appearing inside document filenames, status/notice prose, and timeline details; badges now render only in dedicated receipt slots.
- Split large UI components and stylesheets into focused modules under `src/ui/` and enforced a 400-line cap on source files via Biome (`noExcessiveLinesPerFile`) and `npm run verify`.

## 2.0.7

- Added a GitHub repository icon link in the panel footer and **GitHub** / **Report an issue** links in **Settings** (`rel="noopener noreferrer" referrerPolicy="no-referrer"`).
- Added a one-click **Privacy mode** toggle button in the top header bar, click-to-copy receipt numbers on the Case view, **Copy JSON** actions on the **Source data** tab, **Mark all seen** on the Action center, and relative day ages on **Record updated** and **Filed**.
- Added release, CI, Greasy Fork installs, license, and `@grant none` badges to `README.md`, updated `docs/USAGE.md` and `docs/PRIVACY.md`, and refreshed all documentation screenshots.

## 2.0.6

- Switched the bundled userscript to fully unminified source (aliasing Preact's unminified ESM source and emitting readable multi-line CSS) with a dependency provenance banner and automated Greasy Fork compliance checks in `npm run verify`.
- Added an automated `publish-dist` release job that syncs the verified `caseledger.user.js`, `SHA256SUMS`, and `docs/GREASYFORK.md` listing to the append-only `dist` branch for Greasy Fork.
- Restructured and tightened user and developer documentation (`README.md`, `USAGE.md`, `PRIVACY.md`, `SECURITY.md`, `PUBLISHING.md`, `CONTRIBUTING.md`, `API-SCHEMA.md`).

## 2.0.5

- Rebranded the project to **CaseLedger** (`caseledger-uscis`, `caseledger.user.js`) with a new ledger icon, clean runtime/storage identifiers (`#caseledger`, `CaseLedger` IndexedDB, `data-caseledger-office`, `caseledger.json`), and refreshed screenshots.
- Updated and tightened all documentation (`README.md`, `PRIVACY.md`, `SECURITY.md`, `API-SCHEMA.md`, `CONTRIBUTING.md`, `PUBLISHING.md`), adding direct GitHub Releases install instructions and explicit upstream CaseLens attribution.
- Trimmed pre-fork `1.x` CaseLens entries from `CHANGELOG.md` and linked to upstream for prior history.

## 2.0.4

- Fixed a race condition that could close **Settings** if opened immediately after restoring a case. CaseLedger now preserves the active view while a save, archive, restore, removal, or reset finishes.
- Added a browser regression test for opening **Settings** before a restore completes, and enabled Firefox alongside Chromium and WebKit on macOS using an isolated Firefox data directory.

## 2.0.3

- Clarified the README disclaimer to state explicitly that CaseLedger is an unofficial project not affiliated with, endorsed by, or sponsored by USCIS or DHS.
- Strengthened **Add case** guidance to instruct users to enter only receipts belonging to their own signed-in account.
- Stopped querying status/document endpoints or running scheduled checks for a receipt after USCIS returns a receipt-specific `401` or `403` while the account stays signed in, and clarified the access-denied notice in the case view.

## 2.0.2

- Updated the timeline to record office changes only. The initial reported office stays visible in the case header without creating a timeline entry, the **Offices** filter counts changes only, and filling in a previously missing office name or code no longer triggers a change alert.

## 2.0.1

- Sorted events by latest USCIS activity while keeping the original event time visible below the title when a record is created or updated later. Identical timestamps collapse to one line, and UTC time appears alongside local time when calendar dates differ.
- Expanded **Record details** to show whether a title came from a matching case status or the NIEM dictionary, when CaseLedger first saw the event, and the raw USCIS fields.
- Locked host-page scrolling while the modal is open and switched the backdrop to a solid tint to reduce scroll flicker.
- Configured CI to run one Firefox worker at a time and retain traces on failed browser checks.

## 2.0.0

- Rebuilt from upstream [CaseLens](https://github.com/itsericqiu/uscis-caselens) as a standalone TypeScript/Preact userscript (`caseledger.user.js`) for the signed-in myUSCIS account page. Retired legacy browser extension packages.
- Added automatic discovery and sequential checking of receipts visible on the signed-in page, with minimal manual **Add case** entry, optional labels/reminders, editable/removable failed cases, and persistent removal exclusions.
- Added the Action center (upcoming appointments, evidence requests, unread and failed-check filters), per-source freshness tracking, English/Spanish views, `.ics` calendar reminders, masked and private print/JSON reports, and local case groups.
- Added office badges beside saved receipts on myUSCIS and throughout CaseLedger, with full office names and **Last known** states on failures, omitted values, or archived cases.
- Built the unified case timeline (USCIS records + locally observed changes) with filters for Changes, Events, and Offices, side-by-side document metadata revisions, evidence-to-notice jumps, and validated USPS tracking links.
- Added reproducible GitHub Release artifacts (`caseledger.user.js` + `SHA256SUMS`) and licensed original contributions under [MITNC-1.0](LICENSE) while retaining the [upstream MIT notice](LICENSE.upstream) and dependency licenses in the bundle.

---

*For pre-fork `1.x` release history of the original CaseLens project, see [itsericqiu/uscis-caselens](https://github.com/itsericqiu/uscis-caselens).*
