# Contributing to CaseLedger

## Quick start

Use the Node version in [`.node-version`](.node-version) and install dependencies without running lifecycle scripts:

```sh
npm ci --ignore-scripts
npm run build
```

- Built output: **`dist/caseledger.user.js`** (gitignored; bundles styles, runtime dependencies, NIEM dictionary, and all license notices).
- Local preview sandbox (no userscript install required): **`npm run dev`** serves a synthetic myUSCIS account page with live reload and state-change simulation controls at `http://127.0.0.1:4173` (or `http://127.0.0.1:4173/?open=1` to open the panel immediately).
- Live rebuild of the userscript file: `npm run watch`.
- Test only against synthetic fixtures or your own authorized account. Never commit real receipt numbers, responses, or screenshots.

## Repository layout

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | Account-page gate, shadow root, and session lifecycle |
| `src/services/uscis.ts` | Same-origin read-only requests and receipt discovery |
| `src/services/storage.ts`, `refresh.ts` | Transactional IndexedDB persistence and cancellable check queue |
| `src/domain/schema.ts` | Zod decoders for public and account API envelopes (see [API-SCHEMA.md](docs/API-SCHEMA.md)) |
| `src/domain/` | Case model, date/timezone logic, reconciliation, timeline, NIEM dictionary, timeline sharing |
| `src/ui/` | Preact components, isolated CSS, and portal office badges (keep keyboard accessible + EN/ES copy) |
| `scripts/build.ts` | Bundles unminified `dist/caseledger.user.js` and verifies reproducibility and Greasy Fork compliance |
| `scripts/dev.ts` | Local preview sandbox (`npm run dev`) with synthetic cases, state-change simulators, and live reload |

## Verification suite

```sh
npx playwright install chromium webkit firefox
npm run format
npm run check
npm run test:mutations
```

- **Unit & property tests (`npm test`):** Vitest, `fast-check`, and `fake-indexeddb`. Add negative cases for new fields and date formats.
- **Browser tests (`npm run test:browser`):** Runs Playwright across Chromium, WebKit, and Firefox against intercepted synthetic pages (unexpected network requests fail the test). On macOS, `MOZ_APP_DATA` points to `test-results/firefox-data` to [isolate Firefox test profiles](https://bugzilla.mozilla.org/show_bug.cgi?id=2069536).
- **Source file length:** Source files under `src/` and `scripts/` are capped at **400 lines** (enforced by `npm run lint` for TS/TSX and `npm run verify` for TS/TSX/CSS; only the static NIEM lookup dictionary `src/domain/niem.ts` is exempt).
- **Bundle verification & screenshots:** `npm run verify` confirms byte-for-byte reproducibility, unminified output, source line limits, Greasy Fork size/listing compliance, license notices, and `@grant none`. `npm run screenshots` refreshes the synthetic images in `docs/screenshots/`.
- **Mutation tests (`npm run test:mutations`):** Runs Stryker on change detection, observations, document matching, delivery links, and timeline sharing (`reports/mutation/mutation.html`). `package.json` pins a patched `minimatch` override for Stryker—revisit when upgrading Stryker.

## Commits and releases

Enable the tracked Conventional Commits hook once after cloning:

```sh
npm run hooks
```

Commit subjects must follow strict [Conventional Commits](https://www.conventionalcommits.org/) (`<type>[(scope)][!]: <description>`, ≤ 100 chars), enforced locally by `.githooks/commit-msg` and in CI by `scripts/check-commits.ts`. GitHub Release notes are generated automatically from `CHANGELOG.md` and categorized commits via `scripts/release-notes.ts`. Review [docs/PUBLISHING.md](docs/PUBLISHING.md) before modifying release metadata.
