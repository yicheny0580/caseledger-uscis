# Privacy and storage

CaseLedger runs only on top-level account pages at `https://my.uscis.gov/account*`. It uses your browser's signed-in session for same-origin, read-only `GET` requests with `@grant none` and `@noframes`. There is no analytics, remote runtime code, credential collection, background worker, or external server.

## Network and requests

- **Session & discovery:** At startup and when returning to the tab or navigating within `/account`, CaseLedger checks the case list endpoint and scans visible receipt labels. With **Auto-add cases from myUSCIS** enabled (default), new receipts are saved and checked sequentially, even with the panel closed. Turn auto-add off in **Settings** to manage receipts manually.
- **Case checks:** Each check queries the [detail, status, and document endpoints](API-SCHEMA.md). Subsequent refreshes are manual unless you enable an optional interval (which runs only while the tab is visible).
- **External links & updates:** Clicking the USCIS processing times link opens `egov.uscis.gov/processing-times/` without a receipt or referrer. Clicking **Track with USPS** opens `tools.usps.com` with only the validated tracking number and `no-referrer`; no automatic carrier lookups occur, and Privacy mode hides these links. Your userscript manager may check GitHub Releases for script updates—CaseLedger itself never sends case data to GitHub.

## Local storage and shared profiles

- **IndexedDB (`CaseLedger`):** Stores saved receipt numbers, nicknames, groups, inquiry dates, validated response fields, event observation times, previous statuses, reported offices, historical document metadata, a local change journal, and preferences. The journal can retain earlier status text, tracking numbers, and field values after a record changes or disappears, and private exports include this history. Unmodeled raw fields stay in tab memory only.
- **Browser-profile scope:** Local storage is unencrypted and scoped to the `my.uscis.gov` origin in your browser profile. CaseLedger cannot reliably distinguish different USCIS accounts sharing one browser profile—use a separate browser profile per account.
- **Sign-out & page badges:** Signing out unmounts the panel, clears portal office badges, and cancels in-flight requests, but does not erase saved local data. Portal office badges read saved data only and make no extra network requests. Desktop notifications use a generic body with no case details.

## Privacy mode and deletion

- **Privacy mode:** Hides office badges on the account page and conceals identifiers, offices, external links, and free text inside the panel. The underlying myUSCIS page stays visible, typing in the Add case field remains visible, and masked reports still contain form codes, dates, flags, and counts—review any copy before sharing.
- **Remove:** Deletes one case and its history, keeping a local SHA-256 hash of the receipt so auto-add does not immediately re-add it. (A hash can still be matched against a known receipt; manually adding the receipt clears it.)
- **Erase everything:** In **Settings**, clears all CaseLedger cases, history, and removal hashes, resets preferences, and leaves auto-add off until re-enabled. Previously downloaded files and external calendar reminders remain on your device. Clearing browser site data for `my.uscis.gov` also wipes origin storage (and signs you out).

See [SECURITY.md](../SECURITY.md) for trust boundaries and input handling.
