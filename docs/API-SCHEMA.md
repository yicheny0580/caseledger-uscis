# Data sources and schema

Technical reference for how CaseLedger reads, validates, and reconciles USCIS data.

## Official Case Status API vs. account endpoints

Reviewed the [USCIS developer catalog](https://developer.uscis.gov/apis), [Case Status API](https://developer.uscis.gov/api/case-status), and [OpenAPI 3.0.1 spec](https://developer.uscis.gov/sites/default/files/apidoc_specs/swagger_3.yaml) on December 24, 2026 (`v1.0.0`, SHA-256 `f1112228b54af1d6f631e84e97718b02fcdb704f7865d9591d462cad0469087d`).

The official developer API requires OAuth client credentials and [backend calls](https://developer.uscis.gov/get-started/production-access/demo). CaseLedger holds no client credentials, runs no backend, and makes no developer API calls. The public contract guides the model, and a separate decoder accepts the published shape if supplied to the status parser without assuming the signed-in page returns it.

| Official API (`case_status`) | Account page (`data`) | Meaning |
| --- | --- | --- |
| `receiptNumber`, `formType` | Same names | Identity and form |
| `current_case_status_text_en`, `current_case_status_text_es` | `statusTitle`, `statusTitleSpanish` | Official title |
| `current_case_status_desc_en`, `current_case_status_desc_es` | `statusText`, `statusTextSpanish` | Description (rendered as escaped text) |
| `hist_case_status[].date`, `completed_text_en`, `completed_text_es` | `historicalCaseStatuses[].date`, `statusTitle`, `statusTitleSpanish` | Dated history ([may be null](https://developer.uscis.gov/node/103)) |
| `submittedDate`, `modifiedDate` (non-IOE) | `submissionDate`, `updatedAtTimestamp` (detail endpoint) | Filing and update timestamps (omitted on IOE developer responses) |
| — | `currentActionCodeDate` | Date of current account status |

Receipt validation accepts 3 letters + 10 digits, or 3 letters + `*` + 9 digits ([USCIS guidance](https://www.uscis.gov/tools/checking-your-case-status-online): omit dashes, keep asterisks). A `404` can simply indicate unavailable data; CaseLedger never infers a reason. Notices, evidence requests, documents, jurisdiction, appointments, internal event codes, processing forecasts, and FOIA endpoints are outside the public Case Status API.

## Signed-in account endpoints

These endpoints are undocumented and outside the public specification. The sample payloads below are adapted from upstream [CaseLens](https://github.com/itsericqiu/uscis-caselens) live observations (August 2026) across four cases (`I-485`, `I-485J`, `I-765`, `I-131`), using placeholder receipt numbers. Every response wraps its payload in `{"data": ...}`.

### 1. `GET /account/case-service/api/cases` — case list

- Observed returning `{"data": []}` even with active cases on the account.
- CaseLedger requires a valid JSON list response before mounting, accepting provisional receipt fields (`receiptNumber`, `receipt_number`, `caseNumber`, or `number`).
- Combines list results with visible receipt labels on `/account/applicant` (watching dynamically rendered cards without extra requests or auto-pagination). Already saved, archived, and removed receipts are skipped.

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

- `events[]` carries codes and timestamps without descriptions (observed: 1–8 per case).
- `updatedAtTimestamp` often moves after the visible status date; it indicates a record touch only, not what changed.

### 3. `GET /account/case-service/api/case_status/{num}` — status, history, and office

Primary source for status wording, historical statuses, and reported jurisdiction.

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

- `statusText` can include raw HTML anchors—strip markup and render strictly as text.
- `jurisdiction` and `jurisdictionDescription` render verbatim without remapping (USCIS uses both `TSC` in [SCOPS docs](https://www.uscis.gov/about-us/organization/directorates-and-program-offices/service-center-operations-directorate) and `SSC` in [FY2022 reporting](https://www.uscis.gov/sites/default/files/document/reports/OLA_Signed_IHSAIFTDHS_FY22_5_3_23.pdf#page=15) for Texas Service Center).
- `historicalCaseStatuses[].date` arrives as `MM-DD-YYYY HH:mm:ss` and is parsed explicitly (not via `new Date()`).

### 4. `GET /account/case-service/api/cases/{num}/documents` — document metadata

```json
{"data": [{
  "fileName": "IOE0000000000-0000000000000-part1.tif",
  "contentId": "<43-char opaque base64url id>",
  "type": "Other",
  "createDate": "2026-06-04T02:09:53.542+0000",
  "sourceType": "Applicant Provided"
}]}
```

- Only an opaque `contentId` is returned; CaseLedger never synthesizes download URLs.
- Observed `sourceType` values: `"Applicant Provided"` (`"Other"` / `"G-28"`) and `"USCIS Generated"` (descriptive notice titles such as `Account Acceptance Notice`, `Appointment Scheduled`, or `I-765 C09 Standalone Approval`).

### Skipped endpoints

Prior captures observed `null` from the location endpoint, `204` from processing times, and `404` from the separate history endpoint. CaseLedger skips all three, shows elapsed days, links to the [USCIS processing times tool](https://egov.uscis.gov/processing-times/), and supports optional local inquiry reminders.

## Interpretation and reconciliation rules

### Provisional fields, links, and dates
- **Evidence requests:** Optional fields in [`src/domain/schema.ts`](../src/domain/schema.ts) are provisional (informed by [community examples](https://www.reddit.com/r/USCIS/comments/1ie79d5/)). Missing flags remain unknown, and conflicting flags prompt manual verification.
- **Appointments & events:** Generic appointments never guess interview vs. biometrics. Bare dates and UTC midnight remain calendar dates; `.ics` exports omit personal identifiers. Event titles prefer supplied wording, then the [NIEM 2.1 dictionary](../src/domain/niem.ts), before falling back to an unambiguous same-code status title. Unknown codes stay visible; internal codes never drive predicted outcomes or stages.
- **Notice jumps & USPS links:** Evidence requests jump to a notice only when exactly one notice on the case matches `noticeId` (or `letterId`). Recognized USPS tracking formats in status/notice text ([USCIS delivery guidance](https://www.uscis.gov/forms/filing-guidance/how-to-track-delivery-of-your-notice-or-secure-identity-document-or-card)) become click-only `tools.usps.com` links; unknown carriers and arbitrary links are ignored.

### Timeline and change journal
- **Event sorting:** Newest-first by the latest valid timestamp among event, creation, and update fields (full timestamps outrank date-only values; missing dates fall back to local `firstSeenAt`). Offset timestamps show local time and append UTC when the UTC calendar day differs. Identical creation and update timestamps do not imply a revision.
- **Event & status matching:** Events match exact duplicates first, then `eventId`, then `(eventCode, eventTime, createdTime)`—preserving duplicates, revisions, disappearances, and returns while ignoring reordering. Current status and historical statuses stay distinct, including untitled entries.
- **Office changes:** The first reported office is saved for comparison and private reports. Timeline entries appear only when a known code or name changes (filling a missing field does not trigger an alert) and use local observation time.
- **Diffs & document versions:** Each successful check diffs supported fields against the last known snapshot (recording `updatedAtTimestamp` changes alongside other updates). Documents link metadata revisions by unchanged row, unique `contentId`, or unambiguous `(fileName, sourceType)` pairs.
- **Outages vs. disappearances:** Only a successful response (including an empty list) marks a document or notice as no longer listed. Failed checks, missing lists, and `null` payloads preserve prior records with a warning; missing appointments are never labeled canceled.

## Offline validation

[Schema unit tests](../tests/unit/schema.test.ts) and [Playwright browser tests](../tests/browser/cases.spec.ts) exercise both contracts offline without contacting USCIS. Always use synthetic values when extending fixtures.
