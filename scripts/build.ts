import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { type BuildOptions, build, context, type Plugin } from 'esbuild'
import metadata from '../package.json' with { type: 'json' }

const { homepage, version } = metadata
const source = `${homepage}/releases/latest/download/caseledger.user.js`
const header = `// ==UserScript==
// @name         CaseLedger — Unofficial USCIS Case Tracker
// @namespace    ${homepage}
// @version      ${version}
// @description  See updates, notices and case history in your signed-in USCIS account.
// @match        https://my.uscis.gov/account/*
// @match        https://my.uscis.gov/account
// @run-at       document-idle
// @noframes
// @homepageURL  ${homepage}
// @supportURL   ${homepage}/issues
// @downloadURL  ${source}
// @updateURL    ${source}
// @license      LicenseRef-MITNC-1.0
// @grant        none
// ==/UserScript==`

const bundledDependencies = Object.entries(metadata.dependencies)
  .map(([name, ver]) => `  - ${name} ${ver} (https://www.npmjs.com/package/${name}/v/${ver})`)
  .join('\n')
const provenance = `/*
Built from unminified TypeScript source (${homepage}) via \`npm run build\`.
Bundled dependencies (all unminified):
${bundledDependencies}
*/`

const licenses = [
  'LICENSE',
  'LICENSE.upstream',
  'node_modules/dexie/NOTICE',
  ...Object.keys(metadata.dependencies).map((pkg) => `node_modules/${pkg}/LICENSE`),
]
const notices = licenses
  .map((path) => `${path}\n${readFileSync(path, 'utf8')}`)
  .join('\n')
  .replaceAll('*/', '* /')

const multilineCss: Plugin = {
  name: 'multiline-css',
  setup(buildContext) {
    buildContext.onLoad({ filter: /\.css$/ }, (args) => {
      const css = readFileSync(args.path, 'utf8')
        .replaceAll('\\', '\\\\')
        .replaceAll('`', '\\`')
        .replaceAll('${', '\\${')
        .replaceAll('\r', '\\r')
      return { contents: `export default \`${css}\``, loader: 'js' }
    })
  },
}

const options: BuildOptions = {
  alias: {
    dexie: './node_modules/dexie/dist/dexie.mjs',
    preact: './node_modules/preact/src/index.js',
    'preact/hooks': './node_modules/preact/hooks/src/index.js',
    'preact/jsx-runtime': './node_modules/preact/jsx-runtime/src/index.js',
  },
  entryPoints: ['src/main.tsx'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome120', 'firefox121', 'safari17.4'],
  charset: 'utf8',
  plugins: [multilineCss],
  outfile: 'dist/caseledger.user.js',
  define: {
    __VERSION__: JSON.stringify(version),
    __HOMEPAGE__: JSON.stringify(homepage),
    'process.env.NODE_ENV': '"production"',
  },
  banner: { js: `${header}\n\n${provenance}` },
  footer: {
    js: `/*
MITNC-1.0 covers CaseLedger's original contributions. Upstream CaseLens code
and bundled dependencies retain the separate terms included below.

${notices}
*/`,
  },
  legalComments: 'inline',
  logLevel: 'info',
}

function verifySourceLineLimits() {
  const maxLines = 400
  const exempt = new Set(['src/domain/niem.ts'])
  function walk(dir: string) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name).replaceAll('\\', '/')
      if (entry.isDirectory()) walk(path)
      else if (/\.(?:ts|tsx|css)$/.test(entry.name) && !exempt.has(path)) {
        const lines = readFileSync(path, 'utf8').trimEnd().split('\n').length
        assert.ok(
          lines <= maxLines,
          `${path} has ${lines} lines (limit: ${maxLines}); split into smaller modules`,
        )
      }
    }
  }
  walk('src')
  walk('scripts')
}

function verifyGreasyForkListing() {
  const listing = readFileSync('docs/GREASYFORK.md', 'utf8')
  const rawPrefix = `${homepage.replace('https://github.com/', 'https://raw.githubusercontent.com/')}/main/`
  assert.ok(listing.trim().length > 0, 'docs/GREASYFORK.md must not be empty')
  assert.equal(
    /\/releases\/(?:latest\/)?download\//i.test(listing),
    false,
    'docs/GREASYFORK.md must not contain alternate release download links',
  )
  for (const match of listing.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    const target = match[1] ?? ''
    assert.ok(
      target.startsWith('https://'),
      `docs/GREASYFORK.md links and images must use absolute https:// URLs (found: ${target})`,
    )
    assert.equal(
      /\.user\.js(?:$|[?#])/i.test(target),
      false,
      `docs/GREASYFORK.md must not link to alternate .user.js downloads (found: ${target})`,
    )
    if (target.startsWith(rawPrefix)) {
      const localPath = target.slice(rawPrefix.length)
      assert.ok(
        existsSync(localPath),
        `docs/GREASYFORK.md references missing repo asset: ${localPath}`,
      )
    }
  }
}

if (process.argv.includes('--watch')) await (await context(options)).watch()
else if (process.argv.includes('--check')) {
  const result = await build({ ...options, write: false })
  const file = readFileSync('dist/caseledger.user.js', 'utf8')
  assert.equal(
    file === result.outputFiles[0]?.text,
    true,
    'The installed artifact differs from the build',
  )
  const meta = file.slice(0, file.indexOf('// ==/UserScript=='))
  function values(key: string) {
    return meta.split('\n').flatMap((line) => {
      const parts = line.split(/\s+/)
      return parts[1] === key ? [parts[2]] : []
    })
  }
  assert.ok(meta.startsWith('// ==UserScript==\n'))
  assert.deepEqual(values('@version'), [version])
  assert.equal(metadata.license, 'SEE LICENSE IN LICENSE')
  assert.deepEqual(values('@license'), ['LicenseRef-MITNC-1.0'])
  assert.ok(file.includes('SPDX-License-Identifier: LicenseRef-MITNC-1.0'))
  assert.ok(file.includes(readFileSync('LICENSE.upstream', 'utf8')))
  assert.deepEqual(values('@match'), [
    'https://my.uscis.gov/account/*',
    'https://my.uscis.gov/account',
  ])
  assert.deepEqual(values('@grant'), ['none'])
  assert.deepEqual(values('@noframes'), [undefined])
  for (const key of ['@include', '@connect', '@require', '@resource'])
    assert.deepEqual(values(key), [])
  assert.deepEqual(values('@downloadURL'), [source])
  assert.deepEqual(values('@updateURL'), [source])
  assert.ok(
    Buffer.byteLength(file, 'utf8') < 2 * 1024 * 1024,
    'Bundle exceeds Greasy Fork 2 MB limit',
  )
  const maxLine = file.split('\n').reduce((max, line) => Math.max(max, line.length), 0)
  assert.ok(
    maxLine <= 500,
    `Unexpected long line (${maxLine} chars); bundle must remain unminified`,
  )
  for (const minifiedPath of [
    'node_modules/preact/dist/',
    'node_modules/preact/hooks/dist/',
    'node_modules/preact/jsx-runtime/dist/',
  ])
    assert.equal(
      file.includes(minifiedPath),
      false,
      `Bundled pre-minified dependency: ${minifiedPath}`,
    )
  for (const [name, ver] of Object.entries(metadata.dependencies))
    assert.ok(file.includes(`${name} ${ver}`), `Missing provenance entry for ${name} ${ver}`)
  verifySourceLineLimits()
  verifyGreasyForkListing()
  console.log('Reproducible userscript, metadata, and Greasy Fork compliance verified')
} else await build(options)
