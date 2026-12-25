import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const commitTypes = [
  'feat',
  'fix',
  'docs',
  'refactor',
  'test',
  'ci',
  'chore',
  'perf',
  'style',
  'build',
  'revert',
] as const

export type CommitType = (typeof commitTypes)[number]

export type ParsedCommit = {
  type: CommitType
  scope?: string
  breaking: boolean
  description: string
}

const conventionalPattern =
  /^(feat|fix|docs|refactor|test|ci|chore|perf|style|build|revert)(?:\(([a-z0-9._/-]+)\))?(!)?: ([^\s].*)$/

export function parseConventionalCommit(subject: string): ParsedCommit | undefined {
  const match = conventionalPattern.exec(subject.trim())
  if (!match) return undefined
  return {
    type: match[1] as CommitType,
    scope: match[2] || undefined,
    breaking: match[3] === '!',
    description: match[4] ?? '',
  }
}

export function validateCommitSubject(subject: string): string | undefined {
  const line = subject.trim()
  if (line.startsWith('Merge ')) return undefined
  if (!parseConventionalCommit(line))
    return `Does not match Conventional Commits (<type>[(scope)][!]: <description>): ${line}`
  if (line.length > 100) return `Subject exceeds 100 characters (${line.length}): ${line}`
  return undefined
}

function readMessageSubject(path: string) {
  return (
    readFileSync(path, 'utf8')
      .split(/\r?\n/)
      .find((line) => line.trim().length > 0 && !line.trimStart().startsWith('#')) ?? ''
  )
}

function readRange(range: string) {
  const output = execFileSync('git', ['log', '--no-merges', '--format=%H%x09%s', range], {
    encoding: 'utf8',
  }).trim()
  if (!output) return []
  return output.split('\n').map((line) => {
    const [sha = '', ...rest] = line.split('\t')
    return { sha, subject: rest.join('\t') }
  })
}

function main() {
  const args = process.argv.slice(2)
  const fileIndex = args.indexOf('--file')
  if (fileIndex !== -1) {
    const file = args[fileIndex + 1]
    if (!file) throw new Error('Missing path after --file')
    const error = validateCommitSubject(readMessageSubject(file))
    if (error) {
      console.error(error)
      process.exit(1)
    }
    return
  }

  const rangeIndex = args.indexOf('--range')
  const range = rangeIndex !== -1 ? args[rangeIndex + 1] : undefined
  if (!range) {
    console.error('Usage: node scripts/check-commits.ts --range <base>..<head> | --file <path>')
    process.exit(1)
  }

  const commits = readRange(range)
  const failures = commits
    .map((c) => ({ ...c, error: validateCommitSubject(c.subject) }))
    .filter((c) => c.error)

  if (failures.length) {
    console.error('Invalid Conventional Commit message(s):')
    for (const f of failures) console.error(`  ${f.sha.slice(0, 7)} ${f.error}`)
    process.exit(1)
  }
  console.log(`Verified ${commits.length} commit(s) follow Conventional Commits`)
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] ?? '')) main()
