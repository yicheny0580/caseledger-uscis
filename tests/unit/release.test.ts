import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { parseConventionalCommit, validateCommitSubject } from '../../scripts/check-commits'
import { extractChangelogSection, formatReleaseNotes } from '../../scripts/release-notes'

it('validates strict Conventional Commit subjects and rejects invalid ones', () => {
  for (const good of [
    'feat: add timeline sharing',
    'fix(ui): keep office badges out of filenames',
    'refactor(domain/share)!: simplify output format',
    'chore: release 2.0.8',
    'Merge pull request #12 from user/branch',
  ]) {
    expect(validateCommitSubject(good)).toBeUndefined()
  }

  expect(parseConventionalCommit('feat(ui)!: drop legacy report')).toEqual({
    type: 'feat',
    scope: 'ui',
    breaking: true,
    description: 'drop legacy report',
  })

  for (const bad of [
    'Update README',
    'Feat: uppercase type',
    'feat:missing space',
    'unknown: invalid type',
    'feat(Bad Scope): invalid scope',
    `feat: ${'a'.repeat(100)}`,
  ]) {
    expect(validateCommitSubject(bad)).toBeDefined()
  }
})

it('enforces Conventional Commits via the tracked .githooks/commit-msg hook', () => {
  const dir = mkdtempSync(join(tmpdir(), 'caseledger-hook-'))
  try {
    const file = join(dir, 'COMMIT_EDITMSG')
    writeFileSync(file, '# comment line\n\nfeat(ui): valid message\n')
    expect(spawnSync('.githooks/commit-msg', [file], { encoding: 'utf8' }).status).toBe(0)

    writeFileSync(file, 'Merge branch main\n')
    expect(spawnSync('.githooks/commit-msg', [file], { encoding: 'utf8' }).status).toBe(0)

    writeFileSync(file, 'not a conventional commit\n')
    const rejected = spawnSync('.githooks/commit-msg', [file], { encoding: 'utf8' })
    expect(rejected.status).toBe(1)
    expect(rejected.stderr).toContain('Conventional Commits')

    writeFileSync(file, `fix: ${'x'.repeat(100)}\n`)
    expect(spawnSync('.githooks/commit-msg', [file], { encoding: 'utf8' }).status).toBe(1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

it('extracts changelog highlights and formats categorized release notes with commit and PR links', () => {
  const repo = 'https://github.com/yicheny0580/caseledger-uscis'
  const changelog = [
    '# Changelog',
    '',
    '## 2.0.8',
    '',
    '- Added neutral timeline sharing.',
    '- Retired Print & export.',
    '',
    '## 2.0.7',
    '',
    '- Added GitHub links.',
  ].join('\n')

  expect(extractChangelogSection(changelog, 'v2.0.8')).toBe(
    '- Added neutral timeline sharing.\n- Retired Print & export.',
  )
  expect(extractChangelogSection(changelog, 'v9.9.9')).toBeUndefined()

  const notes = formatReleaseNotes({
    tag: 'v2.0.8',
    prevTag: 'v2.0.7',
    repoUrl: repo,
    changelog,
    checksums: 'abc123  caseledger.user.js',
    commits: [
      { sha: '1111111aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', subject: 'chore: release 2.0.8' },
      {
        sha: '2222222bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
        subject: 'feat(timeline): add sharing (#42)',
      },
      {
        sha: '3333333ccccccccccccccccccccccccccccccccc',
        subject: 'fix!: remove prose office badges',
      },
      {
        sha: '4444444ddddddddddddddddddddddddddddddddd',
        subject: 'refactor: split stylesheets',
        body: 'BREAKING CHANGE: moved CSS into src/ui/styles/',
      },
      {
        sha: '5555555eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
        subject: 'Legacy commit without type',
      },
    ],
  })

  expect(notes).toContain('## Highlights\n\n- Added neutral timeline sharing.')
  expect(notes).not.toContain('release 2.0.8')
  expect(notes).toContain(
    `### Breaking Changes\n\n- remove prose office badges ([\`3333333\`](${repo}/commit/3333333ccccccccccccccccccccccccccccccccc))\n- split stylesheets ([\`4444444\`](${repo}/commit/4444444ddddddddddddddddddddddddddddddddd))`,
  )
  expect(notes).toContain(
    `### New Features\n\n- **timeline:** add sharing ([#42](${repo}/pull/42)) ([\`2222222\`](${repo}/commit/2222222bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb))`,
  )
  expect(notes).toContain(
    `### Other Changes\n\n- Legacy commit without type ([\`5555555\`](${repo}/commit/5555555eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee))`,
  )
  expect(notes).toContain('```text\nabc123  caseledger.user.js\n```')
  expect(notes).toContain(`**Full Changelog**: ${repo}/compare/v2.0.7...v2.0.8`)
})
