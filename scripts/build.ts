import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { type BuildOptions, build, context } from 'esbuild'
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
const options: BuildOptions = {
  alias: { dexie: './node_modules/dexie/dist/dexie.mjs' },
  entryPoints: ['src/main.tsx'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome120', 'firefox121', 'safari17.4'],
  charset: 'utf8',
  loader: { '.css': 'text' },
  outfile: 'dist/caseledger.user.js',
  define: { __VERSION__: JSON.stringify(version), 'process.env.NODE_ENV': '"production"' },
  banner: { js: header },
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
  console.log('Reproducible userscript and metadata verified')
} else await build(options)
