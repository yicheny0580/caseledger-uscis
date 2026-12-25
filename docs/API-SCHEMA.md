# CaseLedger data sources

## Official Case Status API

Checked the [USCIS developer catalog](https://developer.uscis.gov/apis), the [Case Status API page](https://developer.uscis.gov/api/case-status), and its linked [OpenAPI 3.0.1 specification](https://developer.uscis.gov/sites/default/files/apidoc_specs/swagger_3.yaml) on December 24, 2026 (API version `1.0.0`, SHA-256 `f1112228b54af1d6f631e84e97718b02fcdb704f7865d9591d462cad0469087d`).

The official developer service requires OAuth client credentials and [backend calls](https://developer.uscis.gov/get-started/production-access/demo). CaseLedger holds no client credentials, runs no backend, and makes no developer API calls. The public specification guides the data model, and a separate decoder accepts the published shape if supplied to the status parser (without assuming the signed-in page returns it).

| Official response (`case_status`) | Account page (`data`) | Meaning in CaseLedger |
| --- | --- | --- |
| `receiptNumber`, `formType` | Same names | Identity and form |
| `current_case_status_text_en`, `current_case_status_text_es` | `statusTitle`, `statusTitleSpanish` | Official title |
| `current_case_status_desc_en`, `current_case_status_desc_es` | `statusText`, `statusTextSpanish` | Explanation rendered as escaped text |
| `hist_case_status[].date`, `completed_text_en`, `completed_text_es` | `historicalCaseStatuses[].date`, `statusTitle`, `statusTitleSpanish` | Dated status history ([can be null](https://developer.uscis.gov/node/103)) |
| `submittedDate`, `modifiedDate` (non-IOE receipts) | `submissionDate`, `updatedAtTimestamp` (detail endpoint) | Filing and administrative updates (omitted on IOE developer responses) |
| — | `currentActionCodeDate` | Date of the account status |

Receipt parameters accept three letters plus ten digits, or three letters, an asterisk, and nine digits ([USCIS guidance](https://www.uscis.gov/tools/checking-your-case-status-online): omit dashes, keep asterisks). A `404` can simply mean unavailable information; CaseLedger never infers a reason.

The public developer schema does not expose notices, evidence requests, documents, jurisdiction, appointments, internal event codes, or processing forecasts. The separate FOIA service is out of scope.

## Signed-in account endpoints

These account endpoints are undocumented and outside the public specification. The sample payloads below are adapted from upstream [CaseLens](https://github.com/itsericqiu/uscis-caselens) live observations (August 2026) across four cases (`I-485`, `I-485J`, `I-765`, `I-131`), with placeholder receipt numbers. Every response wraps its payload in `{"data": ...}`.

### 1. `GET /account/case-service/api/cases` — case list

Observed returning `{"data": []}` even on accounts with active cases. CaseLedger requires a valid JSON list response before mounting, and accepts valid receipts from `receiptNumber`, `receipt_number`, `caseNumber`, or `number` (provisional field names).

CaseLedger combines this list with visible account-page labels (for example `Receipt # IOE0000000001` on `/account/applicant`) and watches for cards rendered after load without making extra requests. By default, each newly discovered receipt is saved once and queued for the three endpoints below; already saved, archived, and removed receipts are skipped. CaseLedger does not click links or paginate automatically.

### 2. `GET /account/case-service/api/cases/{num}` — case detail

```json
{"data": {
  "receiptNumber": "IOE0000000000",
  "submissionDate": "2026-05-29",
  "submissionTimestamp": "2026-05-29T00:00:00.000Z",
  "formType": "I-485",
  "formName": "Application to Register Permanent Residence or Adjust Status",
  "updatedAt": "2026-07-31",
  "updatedAtTimestamp": "2026-07-31T13:07:45.006Z",
  "closed": false,
  "actionRequired": false,
  "cmsFailure": false,
  "ackedByAdjudicatorAndCms": true,
  "applicantName": "LAST, FIRST",
  "representativeName": "LAST, FIRST",
  "nonElisPaperFiled": false,
  "noticeMailingPrefIndicator": true,
  "docMailingPrefIndicator": false,
  "elisChannelType": "Lockbox",
  "isPremiumProcessed": false,
  "areAllGroupStatusesComplete": false,
  "areAllGroupMembersAuthorizedForTravel": true,
  "elisBeneficiaryAddendum": {},
  "concurrentCases": [], "documents": [], "evidenceRequests": [],
  "addendums": [],
  "notices": [{
    "receiptNumber": "IOE0000000000",
    "letterId": "440000000",
    "generationDate": "2026-06-19T23:43:31.809Z",
    "appointmentDateTime": "2026-07-09T19:00:00.000Z",
    "actionType": "Appointment Scheduled"
  }],
  "events": [{
    "receiptNumber": "IOE0000000000",
    "eventId": "<uuid>",
    "eventCode": "FTA0",
    "createdAt": "2026-07-09",
    "createdAtTimestamp": "2026-07-09T21:59:03.805Z",
    "updatedAt": "2026-07-09",
    "updatedAtTimestamp": "2026-07-09T21:59:03.805Z",
    "eventDateTime": "2026-07-09",
    "eventTimestamp": "2026-07-09T21:58:24.159Z"
  }]
}}
```

- `events[]` carries codes and timestamps without descriptions (observed: 1–8 entries per case).
- `updatedAtTimestamp` can move well after the visible status date; a changed timestamp indicates a record update only, not what changed.

### 3. `GET /account/case-service/api/case_status/{num}` — status, history, and office

Primary source for status text, status history, and reported office.

```json
{"data": {
  "receiptNumber": "IOE0000000000",
  "formType": "I-765",
  "currentActionCode": "FTA0",
  "currentActionCodeDate": "2026-07-09T21:58:24.000Z",
  "statusTitle": "USCIS Is currently Processing the Case",
  "statusText": "As of July 9, 2026, ... <a href=\"...\">www.uscis.gov/addresschange</a> ...",
  "statusTitleSpanish": "...", "statusTextSpanish": "...",
  "jurisdiction": "NSC",
  "jurisdictionDescription": "NEBRASKA SERVICE CENTER",
  "message": "Query was successful for payload {'receipt_number': 'IOE0000000000'}",
  "isPremiumProcessed": false,
  "isPremiumRefunded": false,
  "historicalCaseStatuses": [{
    "date": "07-18-2026 00:00:00",
    "actionCode": "LDA",
    "statusTitle": "Card Was Produced",
    "statusTitleSpanish": "..."
  }]
}}
```

- `statusText` can contain raw HTML anchors; strip tags and render strictly as text (never `innerHTML`).
- `jurisdiction` and `jurisdictionDescription` are displayed as reported without remapping (for example, USCIS uses both `TSC` in [SCOPS documentation](https://www.uscis.gov/about-us/organization/directorates-and-program-offices/service-center-operations-directorate) and `SSC` in [FY2022 reporting](https://www.uscis.gov/sites/default/files/document/reports/OLA_Signed_IHSAIFTDHS_FY22_5_3_23.pdf#page=15) for Texas Service Center).
- `historicalCaseStatuses[].date` uses `MM-DD-YYYY HH:mm:ss` and is parsed explicitly rather than passed to `new Date()`.

### 4. `GET /account/case-service/api/cases/{num}/documents`

```json
{"data": [{
  "fileName": "IOE0000000000-0000000000000-part1.tif",
  "contentId": "<43-char opaque base64url id>",
  "type": "Other",
  "createDate": "2026-06-04T02:09:53.542+0000",
  "sourceType": "Applicant Provided"
}]}
```

- Responses return an opaque `contentId` rather than a download URL; CaseLedger never guesses download links.
- Observed `sourceType` values are `"Applicant Provided"` (typically type `"Other"` or `"G-28"`) and `"USCIS Generated"` (using USCIS's own notice descriptions such as `Account Acceptance Notice`, `Appointment Scheduled`, or `I-765 C09 Standalone Approval`).

### Skipped endpoints

Prior captures saw `null` from the location endpoint, `204` from processing times, and `404` from the separate history path. CaseLedger skips all three, shows elapsed calendar days, links to the [USCIS processing times tool](https://egov.uscis.gov/processing-times/), and lets users store an optional local inquiry reminder.

## Provisional fields, links, and interpretation

- **Evidence requests:** Optional request fields in [`src/domain/schema.ts`](../src/domain/schema.ts) are provisional (informed by [community examples](https://www.reddit.com/r/USCIS/comments/1ie79d5/)). Missing flags stay unknown, contradictory response indicators prompt manual verification, and official notices govern.
- **Appointments & events:** Generic appointments never guess interview vs. biometrics. Midnight UTC and bare dates stay calendar dates, and `.ics` reminders omit personal identifiers. Event titles prefer supplied wording or an unambiguous same-code status title, falling back to the [NIEM 2.1 dictionary](../src/domain/niem.ts); unknown codes stay visible. Internal codes and flags are never turned into decision predictions or inferred stages.
- **Notice jumps & USPS links:** An evidence request links to a notice only when exactly one notice on the same case shares its explicit `noticeId` (or `letterId`). CaseLedger turns recognized USPS tracking numbers in status or notice text ([USCIS delivery guidance](https://www.uscis.gov/forms/filing-guidance/how-to-track-delivery-of-your-notice-or-secure-identity-document-or-card)) into explicit `tools.usps.com` links and ignores unknown carriers or arbitrary links.

## History semantics

- **Event ordering & timestamps:** Events sort newest-first by the latest valid timestamp among event, creation, and update fields (full timestamps take priority over date-only fields; missing dates fall back to first local observation). Timed values with an offset display in local time, adding UTC when the UTC calendar day differs. Identical creation and update times alone do not imply a revision.
- **Event & status reconciliation:** Each event retains a local `firstSeenAt` timestamp. Matching checks identical entries first, then `eventId`, then `(eventCode, eventTime, createdTime)`—preserving duplicates, revisions, disappearances, and reappearances while ignoring pure reordering. Current status and historical statuses remain separate entries, including untitled rows.
- **Office changes:** The initial reported office is stored for comparison and private reports. Timeline office entries appear only when a previously known code or name changes (filling a missing field does not trigger a change) and use local observation time.
- **Change diffs & document versions:** Each successful check compares supported fields against the latest known snapshot; related updates share one diff entry, and `updatedAtTimestamp` changes are recorded even alongside other updates. Documents match unchanged rows, then unique `contentId`, then unambiguous `(fileName, sourceType)` pairs to link metadata revisions.
- **Disappearances vs. outages:** Only a successful response (including an empty list) can mark a document or notice as no longer listed. Failed checks, missing lists, and `null` payloads preserve prior records with a warning; missing appointments are never labeled canceled.

## Validation

[Schema unit tests](../tests/unit/schema.test.ts) and [Playwright browser tests](../tests/browser/cases.spec.ts) exercise both contracts offline without contacting USCIS. Extend fixtures using synthetic values only.
