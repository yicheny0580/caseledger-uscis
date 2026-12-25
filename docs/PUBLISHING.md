# Publishing a release

CaseLedger publishes one verified, unminified userscript (`caseledger.user.js`) to two channels:

- **GitHub Releases (canonical):** Attaches `caseledger.user.js` and `SHA256SUMS` alongside GitHub's tag source archives.
- **Greasy Fork (automated sync):** After creating the GitHub Release, the release workflow commits the exact same verified `caseledger.user.js`, `SHA256SUMS`, and [`docs/GREASYFORK.md`](GREASYFORK.md) to an append-only `dist` branch synced to [CaseLedger on Greasy Fork](https://greasyfork.org/en/scripts/612844-caseledger-unofficial-uscis-case-tracker).

No browser extension stores or npm registries are used.

## Release checklist

1. **Verify metadata:** Confirm `homepage` in [`package.json`](../package.json) points to `https://github.com/yicheny0580/caseledger-uscis` (this generates `@homepageURL`, `@downloadURL`, and `@updateURL`; Greasy Fork automatically rewrites `@downloadURL` and `@updateURL` to `update.greasyfork.org`). Never test an unreviewed build on a live account.
2. **Prepare version PR:** Run **Actions → Prepare release PR** (Release Please) or bump `package.json`, `package-lock.json`, and `CHANGELOG.md` in a PR. Update [`docs/GREASYFORK.md`](GREASYFORK.md) if highlights or setup instructions changed. Enable GitHub Actions PR creation in repository settings if needed.
3. **Run local & CI checks:** Run `npm run check` and `npm run test:mutations`, and confirm CI passes on the PR. `npm run verify` confirms reproducibility, checks the userscript metadata, verifies the bundle is fully unminified and under Greasy Fork's 2 MB limit, and validates [`docs/GREASYFORK.md`](GREASYFORK.md). *(PRs opened by the default Actions token may need a maintainer push to trigger CI.)*
4. **Tag and push:** After merging, tag the verified commit with the exact package version (for example, `v2.0.7`) and push the tag to trigger [`.github/workflows/release.yml`](../.github/workflows/release.yml). Manual dispatch on an unpublished tag can retry a failed run.
5. **Automated build, release, and `dist` sync:** The tag workflow runs read-only CI, checks tag-to-version parity, builds and tests the userscript, verifies `SHA256SUMS`, creates the immutable GitHub Release, and then runs `publish-dist` to push an append-only release commit to the `dist` branch (`caseledger.user.js`, `SHA256SUMS`, `GREASYFORK.md`). A mismatch or existing release fails the workflow—never replace a release in place. *(If `publish-dist` ever hits a transient failure, use **Re-run failed jobs** without touching the GitHub Release.)*
6. **Verify published assets:** Download `caseledger.user.js` and `SHA256SUMS` from the GitHub Release, run `shasum -a 256 -c SHA256SUMS`, spot-check the userscript header and release notes, and confirm the [Greasy Fork listing](https://greasyfork.org/en/scripts/612844-caseledger-unofficial-uscis-case-tracker) synced the new version.

Ship fixes as a new version tag. No USCIS credentials or browser store tokens are required.

## Greasy Fork sync configuration

The [Greasy Fork listing](https://greasyfork.org/en/scripts/612844-caseledger-unofficial-uscis-case-tracker) is configured to sync automatically from the append-only `dist` branch:

- **Code URL:** `https://raw.githubusercontent.com/yicheny0580/caseledger-uscis/dist/caseledger.user.js`
- **Additional info (Markdown):** `https://raw.githubusercontent.com/yicheny0580/caseledger-uscis/dist/GREASYFORK.md`
- **Sync type:** `Automatic`, paired with a GitHub repository `push` webhook (`application/json`) pointing at the maintainer's Greasy Fork webhook endpoint.
- **Publisher account security:** Keep 2FA enabled on the Greasy Fork account since Greasy Fork serves updates to everyone who installs from it.
- **Optional instant webhook trigger (`DIST_PUSH_TOKEN`):** By default, `publish-dist` pushes with `GITHUB_TOKEN`, and Greasy Fork's **Automatic** sync picks up releases periodically (or immediately if GitHub delivers the push webhook). If `GITHUB_TOKEN` pushes do not trigger immediate webhook delivery, add a fine-grained Personal Access Token scoped **only** to `Contents: Read and write` on `caseledger-uscis` as the repository secret `DIST_PUSH_TOKEN`.
- **Screenshots:** Optional gallery images in Greasy Fork's listing editor can be uploaded from [`docs/screenshots/`](screenshots/).
