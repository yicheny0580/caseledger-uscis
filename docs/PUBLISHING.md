# Publishing a userscript release

The sole release artifact is `caselens.user.js`, accompanied by `SHA256SUMS`. GitHub supplies source archives for the tag. No browser stores or npm registry are involved.

1. Verify that `package.json` points at the intended GitHub repository. Update URLs use that repository’s latest release. Never install an unreviewed build in a real account.
2. Prepare the version and changelog in a pull request. For the first clean release the repository already specifies 2.0.0. For subsequent releases, **Actions → Prepare release PR** can use Release Please to propose versions from Conventional Commits. Enable GitHub Actions PR creation in repository settings if necessary. Review the proposed package and lock file changes.
3. Run `npm run check` and `npm run test:mutations`. Review the generated metadata and browser tests. The verify workflow runs for pull requests and pushes to main. A PR opened by the default Actions token may need a maintainer push to start CI.
4. After merging, tag the verified commit with the exact package version, for example `v2.0.0`. Pushing a matching tag starts the release workflow. Manual dispatch on an existing unpublished tag can retry it.
5. The tag workflow reuses read-only CI. It checks the tag, builds once for browser tests, reproduces the file in memory, and uploads that same tested artifact. The isolated publish job checks the SHA-256 digest and creates a GitHub release. A mismatch or existing release fails the job. Never replace a published version in place.
6. Download the two files from the release and run `shasum -a 256 -c SHA256SUMS` from their directory. Check the download and update URLs and release notes.

For a subsequent fix use a new version. No access tokens for USCIS or store credentials are needed at any stage.
