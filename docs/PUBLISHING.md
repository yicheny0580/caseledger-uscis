# Publishing a release

CaseLedger is distributed solely through GitHub Releases, attaching `caseledger.user.js` and `SHA256SUMS` alongside GitHub's tag source archives. No browser extension stores or npm registries are used.

## Release checklist

1. **Verify metadata:** Confirm `homepage` in [`package.json`](../package.json) points to `https://github.com/yicheny0580/caseledger-uscis` (this generates `@homepageURL`, `@downloadURL`, and `@updateURL`). Never test an unreviewed build on a live account.
2. **Prepare version PR:** Run **Actions → Prepare release PR** (Release Please) or bump `package.json`, `package-lock.json`, and `CHANGELOG.md` in a PR. Enable GitHub Actions PR creation in repository settings if needed.
3. **Run local & CI checks:** Run `npm run check` and `npm run test:mutations`, and confirm CI passes on the PR. *(PRs opened by the default Actions token may need a maintainer push to trigger CI.)*
4. **Tag and push:** After merging, tag the verified commit with the exact package version (for example, `v2.0.6`) and push the tag to trigger [`.github/workflows/release.yml`](../.github/workflows/release.yml). Manual dispatch on an unpublished tag can retry a failed run.
5. **Automated build and publish:** The tag workflow runs read-only CI, checks tag-to-version parity, builds and tests the userscript, confirms in-memory reproducibility, checks `SHA256SUMS`, and publishes the GitHub Release. A mismatch or existing release fails the workflow—never replace a release in place.
6. **Verify published assets:** Download `caseledger.user.js` and `SHA256SUMS` from the release, run `shasum -a 256 -c SHA256SUMS`, and spot-check the userscript header and release notes.

Ship fixes as a new version tag. No USCIS credentials or third-party store tokens are required.
