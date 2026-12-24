# Contributing to CaseLens

Use Node from `.node-version` and `npm ci --ignore-scripts`. Run `npm run watch` during development. Load `dist/caselens.user.js` with your userscript manager only on an authorized account. Use synthetic data for testing.

## Source layout

- `src/main.tsx` gates the signed-in page and owns the lifetime of the shadow root and account session.
- `src/services/uscis.ts` owns read-only requests. `src/domain/schema.ts` separates the developer contract from observed account envelopes. See [the field map](docs/API-SCHEMA.md).
- `src/domain` contains the case model, date handling, change comparison, timeline and masked-report projection.
- `src/services/storage.ts` applies atomic changes to IndexedDB. `refresh.ts` serializes requests and handles cancellation.
- `src/ui` contains the Preact views and isolated styles. Keep all controls keyboard accessible and provide English and Spanish text.
- `scripts/build.ts` packages the TypeScript and inline styles into a single installable userscript. Version and update location come from `package.json`.

## Checks

```sh
npx playwright install chromium webkit firefox
npm run format
npm run check
npm run test:mutations
```

- The browser suite runs in Chromium, WebKit and Firefox. Linux CI installs browsers with `--with-deps`. On macOS, Playwright sets `MOZ_APP_DATA` to `test-results/firefox-data` to [keep Firefox test data separate from personal browser data](https://bugzilla.mozilla.org/show_bug.cgi?id=2069536). PDF extraction runs only in Chromium.
- `npm test` runs Vitest, fast-check properties and IndexedDB scenarios. Provide a fresh record per generated input. Model both empty and failed responses. Include negative cases for each new field and date format.
- `npm run test:browser` builds the userscript and exercises the actual file inside intercepted account pages. Network calls outside the fixture routes fail the test. Never copy real case information into fixtures, issue reports, traces or generated documentation.
- `npm run screenshots` refreshes the synthetic documentation images. `npm run verify` checks reproducible output, release metadata and the permission boundary.
- `npm run test:mutations` runs Stryker against change detection, event observations, document matching, USPS links and report projection. Inspect survivors in `reports/mutation/mutation.html`. A passing score does not replace a user-visible regression test.

The package override pins a patched minimatch for Stryker. Revisit it when upgrading the mutation runner and rerun the mutation suite.

Use Conventional Commits for release notes. Review the [publishing workflow](docs/PUBLISHING.md) before changing metadata.
