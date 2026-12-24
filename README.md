# CaseLens

One userscript for the signed-in [USCIS account page](https://my.uscis.gov/account/applicant). Review case changes, notices, evidence requests, appointments and documents together in your browser.

> **Disclaimer**
>
> CaseLens is an unofficial project and is not affiliated with, endorsed by, or sponsored by USCIS or DHS. This project is intended for educational and personal learning purposes only. Use at your own risk. Always refer to your official USCIS notices for accurate case information and instructions.

![CaseLens showing a synthetic case and its notices](docs/screenshots/case.png)

[Action center](docs/screenshots/overview.png) · [Dark mode](docs/screenshots/dark.png) · [Mobile](docs/screenshots/mobile.png) · [Mobile case](docs/screenshots/mobile-case.png) · [Timeline](docs/screenshots/timeline.png) · [Event times](docs/screenshots/events.png) · [Office history](docs/screenshots/offices.png) · [Document versions](docs/screenshots/documents.png) · [Optional fields](docs/screenshots/optional.png) · [Settings](docs/screenshots/settings.png) · [Unavailable receipt](docs/screenshots/unavailable.png)

[Data sources](docs/API-SCHEMA.md) · [Privacy](docs/PRIVACY.md)

## Install

1. Install a userscript manager you trust. Disable any older CaseLens installation before installing v2. The new database starts empty. Old local data is left untouched.
2. From this fork’s [releases](https://github.com/yicheny0580/uscis-caselens/releases), select a **v2** release and open `caselens.user.js`. If v2 is not published yet, build it locally below and open the generated file in your manager. Check the account-page match and the update URL before accepting.
3. Sign in at my.uscis.gov and visit your cases. By default, CaseLens saves every receipt it finds in the account list or visible case labels and checks new cases one at a time. This works even with the panel closed. Cases on additional pages are picked up when those pages load.
4. Click **CaseLens** or press **Alt+U** to see your cases. Escape closes the panel. If a case is missing, use **Add case** and enter only a receipt belonging to your own signed-in account. Some paper cases have limited data online.

The script runs on the account page, using that page’s session. There is no separate extension, service, server, password prompt or background process. The published developer API uses different credentials and a different schema. [See the field comparison](docs/API-SCHEMA.md).

## Using the panel

- **Action center** shows upcoming appointments, indicated action, evidence to review and saved inquiry dates. Select an unread or failed-check filter to narrow the list. **View matching notice** jumps to a unique matching notice within the case. Verify time and place on the actual notice before saving a calendar reminder. A date-only reminder is an all-day event.
- **Office badges** appear beside saved receipts in CaseLens and on visible myUSCIS case labels. The case list and header also show the full office name when available. The badge uses the jurisdiction from the latest status check. **Last known** marks an archived case, a failed status check or a missing office with an earlier saved value. **Office —** means no office is available. CaseLens never guesses an office from the receipt prefix.
- **Refresh** updates one receipt. **Refresh all** checks active cases in sequence. Repeat checks are manual by default. Optional scheduled checks run only when the signed-in page is visible. Desktop notifications are opt-in and omit case details.
- **Overview** shows USCIS wording in the available language, filing information, jurisdiction and the time each source last succeeded. A failed source keeps its last good data with a warning. Missing data stays unknown.
- **Timeline** puts USCIS records and changes observed by CaseLens in date order. **Events** shows every occurrence, including repeated and untranslated codes. The latest USCIS timestamp leads each event. A later recording or update appears above the original event time. Expand **Record details** to see how CaseLens chose the title, when it first saw the event and the exact USCIS timestamps and IDs. **Changes** shows revisions, newly listed items and items that disappeared between successful checks. Expand **Change details** to compare fields. **Mark seen** clears the count and retains the history.
- **Record updated** shows the latest update time for the whole case. CaseLens reads `updatedAtTimestamp` from the case details and falls back to `updatedAt`. Individual events have their own timestamps. The case timestamp alone doesn’t tell you what changed.
- **Timeline → Offices** shows changes to the reported office code or name. The first office sets the starting point for comparisons and stays visible in the case header until it changes. **Observed** gives the time CaseLens detected a change in this browser. USCIS may have recorded it earlier. A reported office change alone cannot confirm a physical transfer. CaseLens cannot reconstruct updates absent from both the account records and its saved checks.
- **Documents** shows names, types, dates, sources and side-by-side revisions. Missing entries are recorded only after a successful list response. A missing notice alone does not establish cancellation. **Source data** shows validated responses from this tab’s last check, including extra fields. No document download URL is guessed.
- **Track with USPS** opens a recognized tracking number on the carrier’s site when you select it. No automatic tracking requests are made.
- **Edit → Labels & reminder** is optional. A nickname replaces the form number in your list. A shared group lets you filter related cases. An inquiry reminder appears in the Action center on the chosen date for an open case. It stays local and never sends an inquiry to USCIS.
- **Archive** pauses tracking. **Remove** deletes the local record and its history, even while loading or after a failure. Correcting a receipt starts a new history after confirmation. Removed or replaced numbers stay excluded until you use **Add case** to restore them. No action here changes a USCIS case.
- **Print & export** starts with a masked summary. Review its scope and preview. A private report can contain personal information anywhere in the text. Printing opens a temporary print window. JSON exports are records for your use, with no import or migration function.
- **Settings → Appearance** follows the system theme by default. Choose **Light** or **Dark** to keep the panel and office badges in that theme.
- **Settings → Auto-add cases from myUSCIS** switches automatic saving on or off. Turning it off leaves existing records intact. **Erase everything** clears v2 records and exclusions, resets preferences and turns auto-add off. Anyone using the same browser profile with a USCIS login can see saved records. Use a separate browser profile for each account.

## Build and verify

Use the Node LTS version in [`.node-version`](.node-version) and npm. Node is only needed for development.

```sh
npm ci --ignore-scripts
npm run build
```

The installable output is **`dist/caselens.user.js`**. It includes styles, dependencies, the event dictionary and license notices. Build products stay out of Git.

```sh
npx playwright install chromium webkit firefox
npm run check
npm run test:mutations
```

[Contributing](CONTRIBUTING.md) · [Release process](docs/PUBLISHING.md) · [Security](SECURITY.md)

## License

This fork’s original contributions are licensed under [MITNC-1.0](LICENSE) (`LicenseRef-MITNC-1.0`). The [upstream CaseLens project](https://github.com/itsericqiu/uscis-caselens) retains Eric Qiu’s [MIT license](LICENSE.upstream). Bundled dependencies retain their own licenses. The installable userscript includes all of these notices.
