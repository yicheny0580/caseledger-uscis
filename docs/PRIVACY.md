# Privacy and storage

CaseLedger runs strictly inside your signed-in `my.uscis.gov` tab. It never sends case data to an external server, never asks for login credentials, and includes no analytics or tracking.

## What network requests happen

- **Reading your account:** While signed in on `https://my.uscis.gov/account*`, CaseLedger makes same-origin, read-only `GET` requests using your existing browser session to read your case list, details, status, and document metadata (see [Data sources](API-SCHEMA.md)).
- **When checks run:** With **Auto-add** on (default), newly visible receipts are checked once automatically. Later checks happen only when you click **Refresh**, or on an opt-in interval while the tab is visible.
- **Links you click:**
  - Opening USCIS processing times navigates to `egov.uscis.gov/processing-times/` without a receipt or referrer.
  - Clicking **Track with USPS** opens `tools.usps.com` with only the validated tracking number and no referrer. No automatic carrier lookups occur, and Privacy mode hides USPS tracking links.
  - Clicking the **GitHub** repository or **Report an issue** links in the footer or Settings opens `github.com/yicheny0580/caseledger-uscis` without any case data or referrer.
- **Script updates:** Your userscript manager checks whichever source you installed from (GitHub Releases or Greasy Fork) for newer versions of `caseledger.user.js`. CaseLedger itself never contacts GitHub or Greasy Fork or sends any case data there.

## What is saved in your browser

- **Local database (`IndexedDB` → `CaseLedger`):** Stores saved receipt numbers, nicknames, groups, inquiry dates, validated case fields, event observation times, previous statuses, reported offices, historical document metadata, a change journal, and your preferences.
  - Because the journal tracks changes over time, it can retain earlier status text, tracking numbers, and field values after USCIS updates or removes them. Private exports include this history.
  - Unmodeled raw response fields stay in tab memory only and are cleared when the tab closes.
- **Shared browser profiles:** Data is stored unencrypted per browser profile for `my.uscis.gov`. Anyone signed into USCIS in the same browser profile can see saved CaseLedger records—use a separate browser profile for each account.
- **Sign-out & notifications:** Signing out closes the panel, removes portal office badges, and cancels in-flight requests, but leaves saved local records intact until you erase them. Portal office badges read local data only. Desktop notifications use a generic message with no case details.

## Privacy mode and deleting data

- **Privacy mode:** Hides office badges on `my.uscis.gov` and conceals receipt numbers, offices, USPS tracking links, and free text inside the panel. Keep in mind that the underlying myUSCIS page remains visible, text typed into **Add case** remains visible, and masked reports still contain form codes, dates, flags, and counts—always review before sharing.
- **Remove a single case:** Deletes that case and its history, storing only a local SHA-256 hash so auto-add will not re-add it automatically. (A known receipt can still be matched against that hash; adding the receipt back manually removes the hash.)
- **Erase everything:** **Settings → Erase everything** clears all saved cases, history, and removal hashes, resets preferences, and turns auto-add off. Files you already downloaded and external calendar reminders stay on your device. Clearing browser site data for `my.uscis.gov` also clears all origin storage and signs you out.

For technical trust boundaries and vulnerability reporting, see [SECURITY.md](../SECURITY.md).
