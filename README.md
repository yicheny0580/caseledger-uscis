# CaseLedger

A single-file userscript for the signed-in [myUSCIS account page](https://my.uscis.gov/account/applicant). Track case updates, office history, notices, evidence requests, appointments, and document revisions directly in your browser.

> **Disclaimer**
>
> CaseLedger is an unofficial, independent project and is not affiliated with, endorsed by, or sponsored by USCIS, DHS, or the upstream CaseLens project. It is intended for educational and personal use only—use at your own risk, and always rely on your official USCIS notices and `my.uscis.gov` for authoritative case details.

![CaseLedger showing a synthetic case and its notices](docs/screenshots/case.png)

[Action center](docs/screenshots/overview.png) · [Dark mode](docs/screenshots/dark.png) · [Mobile](docs/screenshots/mobile.png) · [Mobile case](docs/screenshots/mobile-case.png) · [Timeline](docs/screenshots/timeline.png) · [Event times](docs/screenshots/events.png) · [Office history](docs/screenshots/offices.png) · [Document versions](docs/screenshots/documents.png) · [Optional fields](docs/screenshots/optional.png) · [Settings](docs/screenshots/settings.png) · [Unavailable receipt](docs/screenshots/unavailable.png)

[Data sources](docs/API-SCHEMA.md) · [Privacy](docs/PRIVACY.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)

## Install

CaseLedger is distributed via GitHub Releases as a single userscript (`caseledger.user.js`).

1. **Install a userscript manager you trust.**
   - **Chrome / Edge / Firefox:** [Violentmonkey](https://violentmonkey.github.io/) (open source) or Tampermonkey
   - **Safari:** [Userscripts](https://github.com/quoid/userscripts) (open source)
   - *Note:* Userscript managers can access pages you visit—only use a manager you trust. If you previously installed upstream CaseLens, disable it first to avoid duplicate overlays or `Alt+U` shortcut conflicts.
2. **Install CaseLedger from GitHub Releases.**
   - Open the latest tested script directly: **[Install `caseledger.user.js`](https://github.com/yicheny0580/caseledger-uscis/releases/latest/download/caseledger.user.js)**.
   - Your userscript manager will open an install prompt and handle future updates automatically from GitHub Releases. Verify that `@match` is limited to `https://my.uscis.gov/account*` and `@updateURL` points to `yicheny0580/caseledger-uscis` before confirming.
   - To inspect release notes or verify `SHA256SUMS`, browse the [Releases page](https://github.com/yicheny0580/caseledger-uscis/releases) (or build locally below).
3. **Chrome users — enable user scripts.**
   - Recent Chrome versions block userscripts by default. Open `chrome://extensions`, click **Details** on your userscript manager, and turn on **Allow user scripts**. Without this toggle, the script silently never runs.
4. **Sign in to myUSCIS.**
   - Visit [my.uscis.gov/account/applicant](https://my.uscis.gov/account/applicant). Click **CaseLedger** or press **Alt+U** to open the panel (**Esc** closes it).
   - By default, CaseLedger automatically saves receipts visible on your account page and checks them sequentially, even while the panel is closed. To add a missing receipt manually, click **Add case**—only enter receipts belonging to your own signed-in account.

CaseLedger runs exclusively inside the account page using your browser's existing session (`@grant none`, `@noframes`). There is no separate browser extension, server, credential prompt, analytics, or background process. See [Data sources](docs/API-SCHEMA.md) for how account endpoints compare with the public USCIS developer API.

## Features

- **Action center:** Surfaces upcoming appointments, indicated actions, open evidence requests, and local inquiry reminders, with filters for unread or failed checks. **View matching notice** jumps directly to a unique matching notice; calendar reminders export as `.ics` files (date-only values export as all-day events—always verify time and location on the official notice).
- **Office badges & history:** Displays the reported jurisdiction badge beside saved receipts in CaseLedger and on visible myUSCIS labels, plus the full office name when available. Archived cases, failed checks, and omitted fields keep prior values marked **Last known**; missing offices show **Office —** (CaseLedger never guesses an office from a receipt prefix). **Timeline → Offices** logs office changes by observation time; a reported code change alone cannot confirm a physical transfer.
- **Unified timeline & change journal:** Combines USCIS statuses, events, documents, and locally observed changes in chronological order. **Events** sort by latest USCIS activity (preserving repeated/untranslated codes, NIEM fallbacks, first-seen timestamps, and raw IDs under **Record details**). **Changes** shows additions, revisions, and disappearances with field diffs. **Record updated** reads `updatedAtTimestamp` (falling back to `updatedAt`).
- **Documents & USPS tracking:** Lists document names, types, dates, sources, and side-by-side metadata revisions, recording disappearances only after a successful list response. **Track with USPS** opens validated USPS tracking numbers on `tools.usps.com` only when clicked (no automatic carrier lookups and no guessed document download URLs). **Source data** displays validated responses from the current tab's latest check.
- **Refresh, labels & case controls:** **Refresh** and **Refresh all** run sequentially on demand, with opt-in scheduled intervals (visible tab only) and generic desktop notifications. Add optional nicknames, shared groups, and local inquiry reminders (never sent to USCIS). **Archive** pauses tracking; **Remove** deletes local history and keeps a receipt excluded until restored via **Add case**. Nothing in CaseLedger modifies a USCIS case.
- **Print, export & privacy:** **Print & export** starts in masked mode; private printouts and JSON exports include personal text and full history (records only—no import). **Settings** controls English/Spanish display, Light/Dark/System theme, **Privacy mode**, **Auto-add**, and **Erase everything**. Saved data stays unencrypted in your browser profile—use a separate browser profile for each USCIS account.

## Build and verify

Use the Node version in [`.node-version`](.node-version) and npm (only required for development):

```sh
npm ci --ignore-scripts
npm run build
```

The installable bundle is written to **`dist/caseledger.user.js`** (with inline styles, dependencies, NIEM dictionary, and license notices). Build outputs are gitignored.

```sh
npx playwright install chromium webkit firefox
npm run check
npm run test:mutations
```

[Contributing](CONTRIBUTING.md) · [Release process](docs/PUBLISHING.md) · [Security](SECURITY.md)

## Attribution and license

CaseLedger is an independent project originally forked from Eric Qiu's [CaseLens](https://github.com/itsericqiu/uscis-caselens) (MIT) and rebuilt as a TypeScript/Preact userscript.

- Original CaseLedger contributions are licensed under [MITNC-1.0](LICENSE) (`LicenseRef-MITNC-1.0`).
- Upstream CaseLens portions (including the NIEM event code dictionary and initial API observations) retain Eric Qiu's [MIT license](LICENSE.upstream).
- Bundled runtime dependencies (`preact`, `dexie`, `zod`) retain their own licenses.

All license notices are embedded in the built userscript (`caseledger.user.js`).
