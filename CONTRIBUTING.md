# Contributing to CaseLedger

Use the Node version in [`.node-version`](.node-version) and install dependencies with `npm ci --ignore-scripts`. Run `npm run watch` during development, and test `dist/caseledger.user.js` only against synthetic fixtures or your own authorized account.

## Source layout

- `src/main.tsx` — gates the signed-in account page and manages the shadow root and session lifecycle.
- `src/services/uscis.ts` — same-origin read-only requests and receipt discovery.
- `src/domain/schema.ts` — Zod schemas separating the public developer API contract from observed account envelopes (see [docs/API-SCHEMA.md](docs/API-SCHEMA.md)).
- `src/domain/` — case model, date/timezone handling, change reconciliation, timeline assembly, NIEM dictionary, and masked-report projection.
- `src/services/storage.ts` & `src/services/refresh.ts` — atomic IndexedDB storage and serialized, cancellable case checks.
- `src/ui/` — Preact components, isolated styles, and host-page office badges. Keep controls keyboard accessible and provide both English and Spanish copy.
- `scripts/build.ts` — bundles TypeScript, inline CSS, and license notices into `dist/caseledger.user.js`, reading version and URLs from `package.json`.

## Checks

```sh
npx playwright install chromium webkit firefox
npm run format
npm run check
npm run test:mutations
```

- **Unit & property tests (`npm test`):** Vitest, `fast-check` properties, and `fake-indexeddb` storage scenarios. Include negative cases for new fields and date formats.
- **Browser tests (`npm run test:browser`):** Builds the userscript and runs Playwright across Chromium, WebKit, and Firefox against intercepted synthetic pages (any request outside fixture routes fails the test). PDF export checks run in Chromium. On macOS, Playwright points `MOZ_APP_DATA` to `test-results/firefox-data` to [keep Firefox test data isolated from personal profiles](https://bugzilla.mozilla.org/show_bug.cgi?id=2069536).
- **Verification & screenshots:** `npm run verify` validates reproducible output, license notices, and `@grant none` boundaries. `npm run screenshots` regenerates the synthetic documentation screenshots.
- **Mutation tests (`npm run test:mutations`):** Runs Stryker on change detection, observations, document matching, delivery links, and report projection (report written to `reports/mutation/mutation.html`). Never commit real case data to fixtures, tests, traces, or docs.

`package.json` pins a patched `minimatch` override for Stryker; revisit it when upgrading Stryker and rerun `npm run test:mutations`.

Use Conventional Commits for release notes and review [docs/PUBLISHING.md](docs/PUBLISHING.md) before changing release metadata.
