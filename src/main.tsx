import { render } from 'preact'
import { origin, session } from './services/uscis'
import { App } from './ui/App'
import styles from './ui/styles.css'
import theme from './ui/theme.css'

function accountPage() {
  return (
    location.origin === origin &&
    /^\/account(?:\/|$)/.test(location.pathname) &&
    !/\/(?:sign[-_]?out|logout|sign[-_]?in|login)(?:\/|$)/i.test(location.pathname)
  )
}

function start() {
  if (window.top !== window || !accountPage() || document.getElementById('caselens-v2')) return
  const host = document.createElement('div')
  host.id = 'caselens-v2'
  const shadow = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = theme + styles
  const panel = document.createElement('div')
  shadow.append(style, panel)
  let probe: AbortController | undefined
  let stopped = false
  let url = location.href
  const life = new AbortController()
  const channel =
    typeof BroadcastChannel === 'function' ? new BroadcastChannel('caselens-v2.session') : null

  function unmount() {
    render(null, panel)
    host.remove()
  }
  function stop() {
    if (stopped) return
    stopped = true
    life.abort()
    probe?.abort()
    unmount()
    channel?.close()
  }
  function signOut() {
    if (stopped) return
    channel?.postMessage('logout')
    stop()
  }
  channel?.addEventListener('message', (e) => {
    if (e.data === 'logout') stop()
  })

  async function check() {
    if (stopped) return
    if (!accountPage()) return stop()
    probe?.abort()
    const current = new AbortController()
    probe = current
    try {
      const found = await session(current.signal)
      if (stopped || current.signal.aborted || !accountPage()) return
      if (!host.isConnected) document.body.append(host)
      render(<App found={found} signOut={signOut} />, panel)
    } catch {
      if (!current.signal.aborted) stop()
    }
  }
  const options = { signal: life.signal }
  function navigation() {
    if (url === location.href) return
    url = location.href
    unmount()
    void check()
  }
  const interval = setInterval(navigation, 500)
  life.signal.addEventListener('abort', () => clearInterval(interval))
  window.addEventListener('popstate', navigation, options)
  window.addEventListener('hashchange', navigation, options)
  document.addEventListener(
    'click',
    (e) => {
      const target = e.target
      if (!(target instanceof Element) || target === host) return
      const action = target.closest('a,button,[role=button]')
      if (!action) return
      if (
        /^(sign out|log out|cerrar sesión)$/i.test(action.textContent?.trim() ?? '') ||
        /\/(?:sign[-_]?out|logout)\b/i.test(action.getAttribute('href') ?? '')
      )
        signOut()
    },
    { ...options, capture: true },
  )
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'visible') void check()
    },
    options,
  )
  window.addEventListener(
    'pagehide',
    () => {
      probe?.abort()
      unmount()
    },
    options,
  )
  window.addEventListener(
    'pageshow',
    (e) => {
      if (e.persisted) void check()
    },
    options,
  )
  void check()
}
start()
