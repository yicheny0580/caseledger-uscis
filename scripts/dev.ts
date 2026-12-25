import { readFileSync } from 'node:fs'
import { createServer, type ServerResponse } from 'node:http'
import { context, type Plugin } from 'esbuild'
import metadata from '../package.json' with { type: 'json' }

const port = Number(process.env.PORT ?? 4173)
const host = '127.0.0.1'
const clients = new Set<ServerResponse>()
let bundle = ''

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

const rebuildNotifier: Plugin = {
  name: 'rebuild-notifier',
  setup(buildContext) {
    buildContext.onEnd((result) => {
      const text = result.outputFiles?.[0]?.text
      if (!text) return
      bundle = text
      for (const client of clients) client.write('data: reload\n\n')
    })
  },
}

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CaseLedger Local Sandbox (Synthetic myUSCIS)</title>
  <style>
    body { margin: 0; font: 15px/1.5 system-ui, sans-serif; background: #f6f7f9; color: #1b2430; }
    .topbar { background: #103254; color: #fff; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center; }
    .topbar small { opacity: 0.8; font-size: 12px; }
    .toolbar { background: #fff; border-bottom: 1px solid #d9dfe6; padding: 12px 24px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .toolbar strong { font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: #526071; margin-right: 4px; }
    .toolbar button { font: 500 12px/1.3 system-ui, sans-serif; padding: 6px 10px; border-radius: 6px; border: 1px solid #cbd3dc; background: #fff; color: #1b2430; cursor: pointer; }
    .toolbar button:hover { background: #eef2f6; }
    .toolbar .log { flex: 1 1 100%; font: 12px/1.4 ui-monospace, Menlo, monospace; color: #475569; margin-top: 2px; }
    main { max-width: 820px; margin: 28px auto; padding: 0 20px; display: grid; gap: 14px; }
    .card { background: #fff; border: 1px solid #d9dfe6; border-radius: 10px; padding: 18px 20px; }
    .card h2 { margin: 0 0 6px; font-size: 17px; }
    .card p { margin: 4px 0; color: #475569; }
    .card code { font: 13px/1.4 ui-monospace, Menlo, monospace; color: #0f172a; }
    .hint { font-size: 13px; color: #64748b; }
  </style>
</head>
<body>
  <header class="topbar">
    <div><strong>myUSCIS Local Sandbox</strong> <small>Synthetic data only · v${metadata.version}</small></div>
    <small>Press <strong>Alt+U</strong> or click <strong>CaseLedger</strong> (bottom-right)</small>
  </header>
  <section class="toolbar" aria-label="Dev sandbox controls">
    <strong>Simulate</strong>
    <button id="dev-transfer" type="button">Transfer office (I-485)</button>
    <button id="dev-silent" type="button">Silent update + FTA0 (I-485)</button>
    <button id="dev-doc" type="button">Revise document (I-485)</button>
    <button id="dev-outage" type="button">Toggle 503 outage (I-485)</button>
    <button id="dev-restricted" type="button">Toggle 403 restricted (I-131)</button>
    <button id="dev-reset" type="button">Reset IndexedDB &amp; reload</button>
    <div id="dev-log" class="log">Ready. Click any simulation button, then click Refresh inside CaseLedger.</div>
  </section>
  <main>
    <article class="card">
      <h2>I-485 · Application to Register Permanent Residence or Adjust Status</h2>
      <p>Receipt # <span>IOE0000000001</span></p>
      <p class="hint">Includes RFE, appointment notice, 2 documents, and bilingual status.</p>
    </article>
    <article class="card">
      <h2>I-765 · Application for Employment Authorization</h2>
      <p>Receipt # <span>IOE0000000002</span></p>
      <p class="hint">Includes backdated FTA0 event updated later + silent API timestamp update.</p>
    </article>
    <article class="card">
      <h2>I-131 · Application for Travel Documents</h2>
      <p>Receipt # <span>IOE0000000003</span></p>
      <p class="hint">Online filing with clean received status.</p>
    </article>
  </main>
  <script src="/app.js"></script>
</body>
</html>`

const ctx = await context({
  alias: {
    dexie: './node_modules/dexie/dist/dexie.mjs',
    preact: './node_modules/preact/src/index.js',
    'preact/hooks': './node_modules/preact/hooks/src/index.js',
    'preact/jsx-runtime': './node_modules/preact/jsx-runtime/src/index.js',
  },
  entryPoints: ['scripts/dev-entry.tsx'],
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  target: ['chrome120', 'firefox121', 'safari17.4'],
  charset: 'utf8',
  plugins: [multilineCss, rebuildNotifier],
  define: {
    __VERSION__: JSON.stringify(metadata.version),
    __HOMEPAGE__: JSON.stringify(metadata.homepage),
    'process.env.NODE_ENV': '"development"',
  },
  logLevel: 'info',
})

await ctx.rebuild()
await ctx.watch()

const server = createServer((req, res) => {
  const path = new URL(req.url ?? '/', `http://${host}:${port}`).pathname
  if (path === '/__reload') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    })
    res.write(': connected\n\n')
    clients.add(res)
    req.on('close', () => clients.delete(res))
    return
  }
  if (path === '/app.js') {
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    res.end(bundle)
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(html)
})

server.listen(port, host, () => {
  console.log(`\nCaseLedger local sandbox running:`)
  console.log(`  Portal view:  http://${host}:${port}`)
  console.log(`  Auto-open UI: http://${host}:${port}/?open=1\n`)
})

function shutdown() {
  for (const client of clients) client.end()
  server.close()
  void ctx.dispose().finally(() => process.exit(0))
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
