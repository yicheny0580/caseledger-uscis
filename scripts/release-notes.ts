import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import metadata from '../package.json' with { type: 'json' }
import { type CommitType, parseConventionalCommit } from './check-commits.ts'

export type RawCommit = {
  sha: string
  subject: string
  body?: string
}

export type ReleaseNotesInput = {
  tag: string
  prevTag?: string
  repoUrl: string
  greasyForkUrl?: string
  changelog?: string
  commits: RawCommit[]
  checksums?: string
}

const greasyForkDefault =
  'https://greasyfork.org/en/scripts/612844-caseledger-unofficial-uscis-case-tracker'

const sections: { key: string; title: string; types: CommitType[] }[] = [
  { key: 'feat', title: 'New Features', types: ['feat'] },
  { key: 'fix', title: 'Bug Fixes', types: ['fix'] },
  { key: 'perf', title: 'Performance', types: ['perf'] },
  { key: 'refactor', title: 'Refactoring', types: ['refactor'] },
  { key: 'docs', title: 'Documentation', types: ['docs'] },
  { key: 'test', title: 'Tests', types: ['test'] },
  { key: 'build', title: 'Build & CI', types: ['build', 'ci'] },
  { key: 'chore', title: 'Maintenance', types: ['chore', 'style', 'revert'] },
]

export function extractChangelogSection(markdown: string, tagOrVersion: string) {
  const version = tagOrVersion.replace(/^v/, '')
  const lines = markdown.split(/\r?\n/)
  const heading = `## ${version}`
  const start = lines.findIndex((line) => line.trim() === heading)
  if (start === -1) return undefined
  const body: string[] = []
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i] ?? ''
    if (/^##\s+/.test(line) || line.trim() === '---') break
    body.push(line)
  }
  const text = body.join('\n').trim()
  return text || undefined
}

function linkPrReferences(text: string, repoUrl: string) {
  return text.replace(/\(#(\d+)\)/g, `([#$1](${repoUrl}/pull/$1))`)
}

function formatCommitBullet(
  commit: RawCommit,
  repoUrl: string,
  description: string,
  scope?: string,
) {
  const shortSha = commit.sha.slice(0, 7)
  const shaLink = `[\`${shortSha}\`](${repoUrl}/commit/${commit.sha})`
  const linkedDesc = linkPrReferences(description, repoUrl)
  const prefix = scope ? `**${scope}:** ` : ''
  return `- ${prefix}${linkedDesc} (${shaLink})`
}

function isReleaseBump(subject: string) {
  return /^chore(?:\([^)]+\))?:\s*release\s+v?\d+\.\d+\.\d+/i.test(subject.trim())
}

export function formatReleaseNotes({
  tag,
  prevTag,
  repoUrl,
  greasyForkUrl = greasyForkDefault,
  changelog,
  commits,
  checksums,
}: ReleaseNotesInput) {
  const out: string[] = []
  const highlights = changelog ? extractChangelogSection(changelog, tag) : undefined
  if (highlights) {
    out.push('## Highlights', '', highlights)
  }

  const breaking: string[] = []
  const grouped = new Map<string, string[]>()
  const other: string[] = []

  for (const commit of commits) {
    if (isReleaseBump(commit.subject)) continue
    const parsed = parseConventionalCommit(commit.subject)
    if (!parsed) {
      other.push(formatCommitBullet(commit, repoUrl, commit.subject.trim()))
      continue
    }
    const bullet = formatCommitBullet(commit, repoUrl, parsed.description, parsed.scope)
    const hasBreakingFooter = /^BREAKING[- ]CHANGE:/m.test(commit.body ?? '')
    if (parsed.breaking || hasBreakingFooter) breaking.push(bullet)
    const section = sections.find((s) => s.types.includes(parsed.type))
    const key = section?.key ?? 'other'
    const list = grouped.get(key) ?? []
    list.push(bullet)
    grouped.set(key, list)
  }

  const changeBlocks: string[] = []
  if (breaking.length) changeBlocks.push(['### Breaking Changes', '', ...breaking].join('\n'))
  for (const section of sections) {
    const list = grouped.get(section.key)
    if (list?.length) changeBlocks.push([`### ${section.title}`, '', ...list].join('\n'))
  }
  if (other.length) changeBlocks.push(['### Other Changes', '', ...other].join('\n'))

  if (changeBlocks.length) {
    if (out.length) out.push('')
    out.push('## Changes', '', changeBlocks.join('\n\n'))
  }

  if (out.length) out.push('')
  const downloadUrl = `${repoUrl}/releases/download/${tag}/caseledger.user.js`
  out.push(
    '## Install & Verify',
    '',
    `- **Direct install:** [caseledger.user.js](${downloadUrl})`,
    `- **Greasy Fork:** [CaseLedger on Greasy Fork](${greasyForkUrl})`,
  )
  const sum = checksums?.trim()
  if (sum) {
    out.push('', '```text', sum, '```')
  }

  out.push(
    '',
    prevTag
      ? `**Full Changelog**: ${repoUrl}/compare/${prevTag}...${tag}`
      : `**Full Changelog**: ${repoUrl}/commits/${tag}`,
  )
  return `${out.join('\n')}\n`
}

function git(args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function findPreviousTag(tag: string) {
  try {
    const tags = git(['tag', '--merged', `${tag}^`, '--sort=-v:refname', 'v*'])
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => t && t !== tag)
    return tags[0]
  } catch {
    return undefined
  }
}

function readCommits(range: string): RawCommit[] {
  const raw = git(['log', '--no-merges', '--format=%H%x1f%s%x1f%b%x1e', range])
  if (!raw) return []
  return raw
    .split('\x1e')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [sha = '', subject = '', body = ''] = entry.split('\x1f')
      return { sha: sha.trim(), subject: subject.trim(), body: body.trim() }
    })
}

function readChangelogAt(tag: string) {
  try {
    return git(['show', `${tag}:CHANGELOG.md`])
  } catch {
    return existsSync('CHANGELOG.md') ? readFileSync('CHANGELOG.md', 'utf8') : undefined
  }
}

function main() {
  const args = process.argv.slice(2)
  const tag = args[0]
  if (!tag) {
    console.error('Usage: node scripts/release-notes.ts <tag> [--checksum <path>] [--out <path>]')
    process.exit(1)
  }
  const checksumIndex = args.indexOf('--checksum')
  const checksumPath = checksumIndex !== -1 ? args[checksumIndex + 1] : undefined
  const outIndex = args.indexOf('--out')
  const outPath = outIndex !== -1 ? args[outIndex + 1] : undefined

  const prevTag = findPreviousTag(tag)
  const range = prevTag ? `${prevTag}..${tag}` : tag
  const notes = formatReleaseNotes({
    tag,
    prevTag,
    repoUrl: metadata.homepage,
    changelog: readChangelogAt(tag),
    commits: readCommits(range),
    checksums:
      checksumPath && existsSync(checksumPath) ? readFileSync(checksumPath, 'utf8') : undefined,
  })
  if (outPath) writeFileSync(outPath, notes)
  else process.stdout.write(notes)
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')) main()
