# CaseLens data sources

## Official Case Status API

Checked the [USCIS developer catalog](https://developer.uscis.gov/apis), the [Case Status API page](https://developer.uscis.gov/api/case-status) and its linked [OpenAPI 3.0.1 file](https://developer.uscis.gov/sites/default/files/apidoc_specs/swagger_3.yaml) on December 24, 2026. The API version was 1.0.0. The downloaded specification had SHA-256 `f1112228b54af1d6f631e84e97718b02fcdb704f7865d9591d462cad0469087d`.

The developer service uses OAuth client credentials. [USCIS requires backend calls](https://developer.uscis.gov/get-started/production-access/demo). CaseLens has no client credentials, server or developer API calls. The public contract guides the data model. A separate decoder accepts the published shape if supplied to the status parser. Tests use synthetic responses based on both success variants. This does not imply the signed-in page returns this format.

| Official response under `case_status` | Account page under `data` | Meaning in CaseLens |
| --- | --- | --- |
| `receiptNumber`, `formType` | Same names | Identity and form |
| `current_case_status_text_en`, `current_case_status_text_es` | `statusTitle`, `statusTitleSpanish` | Official title |
| `current_case_status_desc_en`, `current_case_status_desc_es` | `statusText`, `statusTextSpanish` | Explanation rendered as text |
| `hist_case_status[].date`, `completed_text_en`, `completed_text_es` | `historicalCaseStatuses[].date`, `statusTitle`, `statusTitleSpanish` | Dated history. [USCIS also shows a null history](https://developer.uscis.gov/node/103). |
| `submittedDate`, `modifiedDate` on non-IOE receipts | `submissionDate`, `updatedAtTimestamp` on the separate detail response | Filing and administrative updates. The IOE developer response excludes both. |
| No direct equivalent | `currentActionCodeDate` | Date of the account status |

The receipt parameter supports three letters followed by ten digits, or three letters, an asterisk and nine digits. [USCIS receipt guidance](https://www.uscis.gov/tools/checking-your-case-status-online) says to omit dashes and retain asterisks. The official 404 response can indicate unavailable information. CaseLens avoids inferring a reason. Public API error semantics do not define the behavior of the account endpoints.

The developer schema does not promise notices, evidence requests, documents, jurisdiction, appointment information, internal event codes or processing forecasts. The separate FOIA service is outside this userscript.

## Signed-in account observations

These endpoints are undocumented. They are not covered by the public specification. The following examples were captured live from a logged-in my.uscis.gov session (August 2026) against four
real cases (I-485, I-485J, I-765, I-131). Receipt numbers below are placeholders.

Every response is wrapped in a `{"data": ...}` envelope. Unwrap `.data` first.

---

## 1. `GET /account/case-service/api/cases` — case list

The observed response was `{"data": []}` even with four active cases. CaseLens checks for a successful JSON list response before mounting. If the list contains objects, the parser accepts a valid receipt in `receiptNumber`, `receipt_number`, `caseNumber` or `number`. These field variants are provisional.

CaseLens combines these receipts with visible labels on the account page, such as `Receipt # IOE0000000001` on `/account/applicant`. It also watches for labels that render later. Discovery itself needs no additional requests. By default, each new receipt is saved once and queued for the three checks below. Already saved, archived and explicitly removed cases are skipped. The script does not follow links or load more pages to look for cases.

## 2. `GET /account/case-service/api/cases/{num}` — case detail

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

Key points:
- `formType` here is what the processing-times URL needs.
- `events[]` carries **codes only, no text** — render via `eventCode` +
  `eventDateTime`. Observed counts ranged 1–8 per case, often more granular
  than the visible Case History tab.
- `updatedAtTimestamp` can be **much newer than the visible status date**
  (observed: status dated Jul 9, record updated Jul 31). A changed timestamp is evidence of a record update alone.

## 3. `GET /account/case-service/api/case_status/{num}` — status + history + office

The richest endpoint. This is the real status source, not #2.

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
    "statusTitle": "This project produced your new card ...",
    "statusTitleSpanish": "..."
  }]
}}
```

Key points:
- **`statusText` contains raw HTML anchors.** Never assign it with `innerHTML`.
  Strip tags and render as text.
- `jurisdiction` / `jurisdictionDescription` is the reported **jurisdiction**
  (endpoint #4 returns null). Observed: NBC = National Benefits Center,
  NSC = Nebraska Service Center.
- CaseLens displays the jurisdiction code as supplied. For example, USCIS
  [uses TSC for the Texas Service Center](https://www.uscis.gov/about-us/organization/directorates-and-program-offices/service-center-operations-directorate)
  and also lists it as SSC in [Appendix C of its FY2022 report](https://www.uscis.gov/sites/default/files/document/reports/OLA_Signed_IHSAIFTDHS_FY22_5_3_23.pdf#page=15).
  The office name and code come from the same status record.
- `historicalCaseStatuses[]` is a **status timeline with dates and text**
  — the best timeline source available. Dates use `MM-DD-YYYY HH:mm:ss`, which
  `new Date()` does NOT parse reliably; parse manually.
- Observed counts: 0–4 entries. Some cases have none.

## 4. `GET /account/case-service/api/cases/{num}/documents`

```json
{"data": [{
  "fileName": "IOE0000000000-0000000000000-part1.tif",
  "contentId": "<43-char opaque base64url id>",
  "type": "Other",
  "createDate": "2026-06-04T02:09:53.542+0000",
  "sourceType": "Applicant Provided"
}]}
```

Note: `.tif` files, no direct `url` field — only an opaque `contentId`. Name
field is `fileName`, date field is `createDate`.

`sourceType` takes exactly two values on the observed account (2026-08-12):
`"Applicant Provided"` (the filer's own uploads, always type `"Other"` or
`"G-28"`) and `"USCIS Generated"`. USCIS-generated documents always carry a
specific `type` in USCIS's own wording — observed values:

- `Account Acceptance Notice`
- `Appointment Scheduled`
- `I-765 C09 Standalone Approval` (the form and category are in the type
  string itself)

## Other observed endpoints

The previous captures returned null data from the location endpoint, 204 from processing times and 404 from the separate history path. CaseLens skips all three. It uses reported jurisdiction and status history, shows elapsed calendar days, and links to the [USCIS processing times tool](https://egov.uscis.gov/processing-times/). Users can save the inquiry date they obtain there. Jurisdiction does not identify a physical transfer. No time-to-decision estimate is inferred.

## Evidence, events and appointments

The captured evidence lists were empty. Optional request fields in [the decoder](../src/domain/schema.ts) are provisional, informed by [community examples](https://www.reddit.com/r/USCIS/comments/1ie79d5/). They include request and notice identifiers, generation and expiration dates, recorded response counts and dates, and response, expiration and finalization flags. Missing flags remain unknown. Contradictory response indicators prompt verification. The dates and instructions on the official notice govern.

Generic appointments cannot identify an interview or biometrics visit. Midnight UTC and date-only values are handled conservatively as calendar dates. The calendar file omits names and identifiers.

The timeline shows supplied event wording or an unambiguous status title associated with the same code on the case. Fallback definitions come from the existing [NIEM 2.1 dictionary](../src/domain/niem.ts). Unknown codes remain visible. Internal descriptions, group flags and record timestamps are never converted into a predicted decision, travel authorization or case stage. Optional event descriptions, additional history text and jurisdiction fields on individual events or history records are provisional. The captured events only supplied codes and timestamps.

## Relationships and delivery

An evidence request can jump to a notice on the same case when exactly one notice has the matching explicit `noticeId` or, if absent, `letterId`. A request ID, matching date or similar text cannot establish a link. The standalone notice ID and optional notice text, carrier and tracking fields are provisional. Check the actual USCIS notice.

Status descriptions and notice wording can contain labeled tracking numbers. [USCIS describes USPS delivery](https://www.uscis.gov/forms/filing-guidance/how-to-track-delivery-of-your-notice-or-secure-identity-document-or-card). CaseLens builds links to tools.usps.com for recognized USPS formats. Unknown carriers and arbitrary links in response text are excluded. Only selecting the link opens the carrier page.

## History semantics

- The timeline combines USCIS records and local observations, newest first. Each event is ordered by the latest valid time among the event, creation and update fields. A timestamp takes priority over the corresponding date-only field. The headline identifies the time used for sorting. Other distinct times appear below the event title. Identical creation and update times alone do not establish that the record was revised.
- If all three times are missing, the first local observation determines the position. **Record details** preserves the original fields, including exact timestamps. Timed values with an offset display in the browser’s time zone. When UTC falls on a different calendar day, CaseLens also shows the UTC time.
- Each event has a local first observation, including the initial snapshot. CaseLens matches identical occurrences first, then uses `eventId` or a combination of code, event and creation timestamps. It preserves duplicate occurrences, revisions, disappearances and returns. A later reordering alone produces no change. The current status and each history entry remain separate, including entries without a title. Status records absent from a later response retain their original dates.
- The first reported office is saved for comparison and private reports. The timeline shows an office change only when a previously known code or name changes. Adding a missing field alone creates no change. The Offices filter counts only those changes. Event and status records retain any office details supplied with them. Office changes use the time of observation, since the status response supplies no transfer date.
- Each successful check compares the supported fields against their most recent known values. Related changes to one record share an entry with a field comparison. Changes to the case update timestamp are logged even alongside other changes. A missing scalar field remains unknown. A successful empty collection can show that records are no longer listed. A missing or failed collection cannot.
- This is a record of what the signed-in page supplied and what this browser observed. Changes between checks, or before tracking began, may be unavailable. CaseLens makes no additional requests to populate the timeline.
- Document comparison matches unchanged rows, then unique content IDs. For a replaced content ID, an unambiguous filename and source pair can connect two metadata versions. Ambiguous replacements appear as separate list changes. Previous and current metadata are saved with the local journal. No document files are downloaded.
- A successful document or notice list can report that an entry is no longer listed. Failed checks, missing lists and null responses do not establish a disappearance. A case with a missing notice list keeps the previous notices with a warning. A missing appointment is never described as a cancellation.

## Validation

The [schema tests](../tests/unit/schema.test.ts) and [browser scenarios](../tests/browser/cases.spec.ts) exercise both contracts without contacting USCIS. The v2 implementation has not been checked with real accounts. Extend the fixtures only with synthetic values.
