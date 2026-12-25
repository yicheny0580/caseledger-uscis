# Using CaseLedger

CaseLedger adds a floating **CaseLedger** button to your signed-in `my.uscis.gov` account page. Everything stays local to your browser, and nothing in CaseLedger modifies your USCIS account.

## Opening and shortcuts

| Action | Shortcut / Control |
| --- | --- |
| Open or close the panel | Click **CaseLedger** or press **Alt+U** |
| Close the panel | Press **Esc** |
| Switch language / theme | **Settings** → English or Español; Match system, Light, or Dark |

By default, CaseLedger automatically saves receipts listed on your account page and checks them one at a time, even while the panel is closed. Turn **Settings → Auto-add cases from myUSCIS** off if you prefer to add receipts manually.

## Views and features

### Action center
- Highlights upcoming appointments, cases marked action-required, open evidence requests, and local inquiry reminders.
- Filter the list by **Unread** or **Check failed** to focus on what needs attention, or click **Mark all seen** to clear unread badges across visible cases in one step.
- **View matching notice** jumps straight to the matching notice when a unique match exists.
- Calendar reminders export as `.ics` files (date-only values export as all-day events). Always verify appointment times and locations against your official USCIS notice.

### Office badges and office history
- Displays the reported jurisdiction code beside each saved receipt in CaseLedger and next to visible receipt labels on `my.uscis.gov`, plus the full office name when available.
- **Last known** indicates an archived case, a failed status check, or a check that omitted the office while an earlier value is on file.
- **Office —** means no office has been reported. CaseLedger never guesses an office from a receipt prefix.
- **Timeline → Offices** records changes to the reported office code or name using the time your browser observed the change. A reported office change alone cannot confirm a physical case transfer.

### Overview and case timeline
- **Overview** shows USCIS status wording (in English or Spanish when supplied), filing details, jurisdiction, a quick copy button beside the receipt number, and when each data source last succeeded. Failed sources keep their last saved data with a warning.
- **Record updated** shows the case-level update time (`updatedAtTimestamp`, falling back to `updatedAt`) along with its relative age, which can change even when the visible status wording does not.
- **Timeline** merges USCIS records and locally observed changes chronologically:
  - **Share timeline** opens a clean, neutral plain-text popover (with UTC and US time zone options) ready to copy and share—including milestones, API events, silent record updates, and reported office changes while omitting receipt numbers, names, filenames, free text, and internal IDs.
  - **Events** sort by the latest USCIS activity. Expand **Record details** to see the title source (NIEM event code dictionary or matching case status), when CaseLedger first saw the event, and the raw USCIS timestamps and IDs.
  - **Changes** lists additions, revisions, and disappearances between successful checks with field-by-field diffs. **Mark seen** clears unread badges without deleting history.

### Documents and USPS tracking
- **Documents** displays file names, types, dates, sources, and side-by-side metadata revisions.
- Entries are marked no longer listed only after a successful list response (never after an outage or error). A missing notice alone does not establish cancellation.
- **Track with USPS** opens recognized USPS tracking numbers on `tools.usps.com` only when you click the link. CaseLedger makes no automatic carrier lookups and never guesses document download URLs.
- **Source data** shows the validated responses from the current tab's latest check, with a **Copy JSON** action for each source.

### Refresh, labels, and case controls
- **Refresh** updates one case; **Refresh all** checks active cases sequentially.
- Automatic repeat checks are off by default; optional intervals (15, 30, or 60 minutes) run only while the signed-in tab is visible. Opt-in desktop notifications omit case details.
- **Edit → Labels & reminder** lets you set an optional nickname, a shared group for filtering related cases, and a local inquiry reminder date (never sent to USCIS).
- **Archive** pauses checks while keeping saved history. **Remove** deletes the local record and keeps that receipt excluded from auto-add until you add it back via **Add case**.
- Correcting a receipt number starts a clean history after confirmation.

### Privacy and data
- **Privacy mode** (accessible in one click via the eye icon in the header or in **Settings**) conceals identifiers, portal office badges, USPS tracking links, and free text across the panel.
- **Settings → Erase everything** wipes all saved cases, history, and removal exclusions, resets preferences, and leaves auto-add off.

## Troubleshooting

- **The CaseLedger button never appears (Chrome):** Open `chrome://extensions`, open **Details** on your userscript manager, and enable **Allow user scripts**. Reload `my.uscis.gov`.
- **A receipt shows access denied or unavailable:** Only receipts accessible to your signed-in account can be queried. Some paper-filed cases have limited online data, and CaseLedger stops querying a receipt after a receipt-specific `401`/`403` response.
- **Sharing a browser with another applicant:** Local storage is scoped to the browser profile, not the USCIS login. Use a separate browser profile for each USCIS account.
- **Upgrading from upstream CaseLens:** Disable CaseLens in your userscript manager before using CaseLedger so the two scripts do not share the `Alt+U` shortcut or render duplicate badges.

## Screenshots

All screenshots use synthetic fixture data:

- **Main views:** [Case view](screenshots/case.png) · [Action center](screenshots/overview.png) · [Dark mode](screenshots/dark.png) · [Mobile overview](screenshots/mobile.png) · [Mobile case](screenshots/mobile-case.png)
- **History & records:** [Timeline](screenshots/timeline.png) · [Event timestamps](screenshots/events.png) · [Office history](screenshots/offices.png) · [Document revisions](screenshots/documents.png)
- **Controls & edge cases:** [Optional fields](screenshots/optional.png) · [Settings](screenshots/settings.png) · [Unavailable receipt](screenshots/unavailable.png)
