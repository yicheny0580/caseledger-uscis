# Publishing a release

Releases are distributed solely through GitHub Releases, attaching `caseledger.user.js` and `SHA256SUMS` alongside GitHub's tag source archives.

1. Confirm `homepage` in [`package.json`](../package.json) points to `https://github.com/yicheny0580/caseledger-uscis` (this drives `@homepageURL`, `@downloadURL`, and `@updateURL`). Never install an unreviewed build against a real account.
2. Prepare the version bump and changelog in a pull request. **Actions → Prepare release PR** uses Release Please to propose versions from Conventional Commits (enable GitHub Actions PR creation in repository settings if needed). Review `package.json`, `package-lock.json`, and `CHANGELOG.md`.
3. Run `npm run check` and `npm run test:mutations` locally, and verify CI passes on the PR. (A PR opened by the default Actions token may need a maintainer push to trigger CI.)
4. After merging, tag the verified commit with the exact package version (for example, `v2.0.5`) and push the tag to trigger [`.github/workflows/release.yml`](../.github/workflows/release.yml). Manual workflow dispatch on an unpublished tag can retry a failed run.
5. The release workflow runs read-only CI, checks the tag against `package.json`, builds and tests the userscript, verifies byte-for-byte reproducibility in memory, and uploads the exact tested artifact. The publish job verifies `SHA256SUMS` and creates the GitHub Release; a checksum mismatch or existing release fails the job. Never replace a published release in place.
6. Download `caseledger.user.js` and `SHA256SUMS` from the published release, run `shasum -a 256 -c SHA256SUMS`, and spot-check the userscript metadata header and release notes.

Ship fixes as a new version tag. No USCIS credentials or store API tokens are required.
