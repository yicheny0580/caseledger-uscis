import { liveQuery } from 'dexie'
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { defaults, type Entry, type Preferences, unread } from '../domain/model'
import { sources } from '../domain/schema'
import { language } from '../domain/summary'
import { Refresh } from '../services/refresh'
import { Store } from '../services/storage'
import { watchReceipts } from '../services/uscis'
import { AccountBadges } from './accountBadges'
import { Case } from './Case'
import { Icon, Label, PreferencesContext } from './common'
import { Confirm, Editor, Settings } from './Forms'
import { Overview } from './Overview'
import { Receipt, ReceiptProvider } from './Receipt'
import { Report } from './Report'

type Page = 'home' | 'case' | 'add' | 'edit' | 'remove' | 'settings' | 'erase' | 'report'
type Route = { page: Page; active?: string; archived: boolean; group: string }
type Alert = 'storage' | 'busy'
type Props = { found: string[]; signOut: () => void }

// WebKit can scroll the page behind a modal when a wheel gesture starts on
// the header. Remove our rule on close or unmount without editing page styles.
function lockPageScroll() {
  const root = document.scrollingElement ?? document.documentElement
  const gutter =
    document.documentElement.clientWidth < window.innerWidth
      ? 'scrollbar-gutter: stable !important;'
      : ''
  const style = document.createElement('style')
  style.textContent = `${root === document.body ? 'body' : ':root'} {
    overflow: hidden !important;
    overscroll-behavior: none !important;
    ${gutter}
  }`
  document.head.append(style)
  return () => style.remove()
}

function useTheme(preference: Preferences['theme']) {
  const [system] = useState(() => window.matchMedia('(prefers-color-scheme: dark)'))
  const [dark, setDark] = useState(system.matches)
  useEffect(() => {
    const change = () => setDark(system.matches)
    system.addEventListener('change', change)
    change()
    return () => system.removeEventListener('change', change)
  }, [system])
  return preference === 'auto' ? (dark ? 'dark' : 'light') : preference
}

export function App({ found, signOut }: Props) {
  const [open, setOpen] = useState(false)
  const [route, navigate] = useState<Route>({ page: 'home', archived: false, group: '' })
  const { page, active, archived, group } = route
  const [problem, setProblem] = useState<Alert>()
  const [discovery, setDiscovery] = useState<string[]>([])
  const [storedPrefs, setPrefs] = useState<Preferences>()
  const prefs = storedPrefs ?? defaults
  const theme = useTheme(prefs.theme)
  const [all, setRows] = useState<Entry[]>([])
  const [now, setNow] = useState(() => new Date())
  const [, redraw] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const main = useRef<HTMLElement>(null)
  const t = language(prefs.lang)
  const latest = useRef({ prefs, all })
  latest.current = { prefs, all }

  const [db] = useState(() => new Store())
  const [badges] = useState(() => new AccountBadges())
  const [life] = useState(() => new AbortController())
  const [queue] = useState(
    () =>
      new Refresh(db, {
        update: () => redraw((i) => i + 1),
        signOut,
        busy: () => setProblem('busy'),
        error: () => setProblem('storage'),
        changed: () => {
          const { prefs: p } = latest.current
          if (!p.notify || !('Notification' in window) || Notification.permission !== 'granted')
            return
          try {
            new Notification('CaseLedger', {
              body: language(p.lang)('A saved case changed.', 'Cambió un caso guardado.'),
              tag: 'caseledger',
            })
          } catch {
            /* The browser can disable notifications at any time. */
          }
        },
      }),
  )

  useLayoutEffect(() => {
    const subscription = liveQuery(() => db.snapshot()).subscribe({
      next: ({ prefs, rows }) => {
        for (const previous of latest.current.all) {
          if (!rows.some((x) => x.id === previous.id && !x.archived)) queue.cancel(previous.id)
        }
        setPrefs(prefs)
        setRows(rows)
      },
      error: () => setProblem('storage'),
    })
    return () => {
      life.abort()
      subscription.unsubscribe()
      queue.stop()
      badges.clear()
      db.close()
    }
  }, [db, queue, life, badges])

  useLayoutEffect(() => {
    badges.update(prefs.hide ? [] : all, prefs.lang, theme)
  }, [all, badges, prefs.hide, prefs.lang, theme])

  const autoAdd = storedPrefs?.autoAdd
  const suggest = !autoAdd && open && page === 'add' && !prefs.hide
  const watch = autoAdd || suggest || (!prefs.hide && all.length > 0)
  useLayoutEffect(() => {
    if (!watch) {
      badges.clear()
      return
    }
    return watchReceipts(
      found,
      (receipts) => {
        if (!autoAdd && !suggest) return
        setDiscovery(receipts)
        if (!autoAdd || !receipts.length) return
        void db.addDiscovered(receipts, life.signal).then(
          (ids) => {
            if (life.signal.aborted) return
            for (const id of ids) void queue.run(id)
          },
          () => {
            if (!life.signal.aborted) setProblem('storage')
          },
        )
      },
      badges.scan,
    )
  }, [autoAdd, suggest, watch, badges, db, found, life, queue])

  useEffect(() => {
    function toggle(e: KeyboardEvent) {
      const target = e.composedPath()[0]
      if (
        !e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.code !== 'KeyU' ||
        (target instanceof HTMLElement &&
          (target.matches('input,textarea,select') || target.isContentEditable))
      )
        return
      e.preventDefault()
      setOpen((v) => !v)
    }
    document.addEventListener('keydown', toggle)
    return () => document.removeEventListener('keydown', toggle)
  }, [])

  function refreshAll() {
    for (const row of latest.current.all) if (!row.archived) void queue.run(row.id)
  }
  useEffect(() => {
    const minutes = prefs.interval
    if (![15, 30, 60].includes(minutes)) return
    const timer = setInterval(() => {
      if (document.visibilityState !== 'visible') return
      for (const row of latest.current.all) {
        if (!row.archived && row.detail.error !== 'restricted') void queue.run(row.id)
      }
    }, minutes * 60000)
    return () => clearInterval(timer)
  }, [prefs.interval, queue])

  useLayoutEffect(() => {
    if (!open) return dialog.current?.close()
    setNow(new Date())
    dialog.current?.showModal()
    return lockPageScroll()
  }, [open])
  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(timer)
  }, [open])
  useLayoutEffect(() => {
    if (!open) return
    main.current?.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [open, page, active])

  function write(p: Promise<unknown>) {
    return p.catch(() => setProblem('storage'))
  }
  const overview: Route = { page: 'home', archived, group }
  function setPage(page: Page) {
    navigate({ ...route, page })
  }
  function select(id: string) {
    navigate({ ...route, page: 'case', active: id })
  }
  function navigateAfterWrite(next: Route) {
    // IndexedDB may finish after the user has navigated, even back to the same case.
    navigate((current) => (current === route ? next : current))
  }
  const available = discovery.filter((n) => !all.some((r) => r.receipt === n))
  const row = all.find((r) => r.id === active)
  const visible = all.filter((x) => x.archived === archived)
  const groups = Array.from(new Set(visible.map((x) => x.group).filter(Boolean)))
  const rows = visible.filter((x) => prefs.hide || !groups.includes(group) || group === x.group)
  const total = all.reduce((n, row) => (row.archived ? n : n + unread(row)), 0)
  const back = () => setPage(row ? 'case' : 'home')
  const add = () => setPage('add')
  function view() {
    if (page === 'settings')
      return (
        <Settings
          update={(next) => write(db.settings.put(next, 'prefs'))}
          erase={() => setPage('erase')}
        />
      )
    if (page === 'erase')
      return (
        <Confirm
          erase
          back={() => setPage('settings')}
          confirm={() => {
            queue.stop()
            void write(
              db.erase().then(() => {
                navigateAfterWrite({ page: 'home', archived: false, group: '' })
                setProblem(undefined)
              }),
            )
          }}
        />
      )
    if (page === 'report') return <Report rows={all} selected={row?.id} />
    if (page === 'add' || (page === 'edit' && row)) {
      const old = page === 'edit' ? row : undefined
      return (
        <Editor
          key={old?.id ?? 'new'}
          row={old}
          available={available}
          back={back}
          save={async (info) => {
            const saved = await db.edit(info, old?.id)
            if (old && old.id !== saved.id) queue.cancel(old.id)
            navigateAfterWrite({
              page: 'case',
              active: saved.id,
              archived: saved.archived,
              group: '',
            })
            if (!old || old.id !== saved.id) void queue.run(saved.id)
          }}
        />
      )
    }
    if (row && page === 'remove')
      return (
        <Confirm
          erase={false}
          back={back}
          confirm={() => {
            queue.cancel(row.id)
            void write(db.remove(row.id).then(() => navigateAfterWrite(overview)))
          }}
        />
      )
    if (row && page === 'case')
      return (
        <Case
          row={row}
          index={all.indexOf(row) + 1}
          key={row.id}
          now={now}
          pending={queue.pending(row.id)}
          raw={queue.raw.get(row.id)}
          retry={() => queue.run(row.id)}
          edit={() => setPage('edit')}
          remove={() => setPage('remove')}
          seen={() => write(db.seen(row.id, row.journal[0]?.number ?? 0))}
          archive={() => {
            queue.cancel(row.id)
            void write(db.archive(row.id, !row.archived).then(() => navigateAfterWrite(overview)))
          }}
        />
      )
    return (
      <Overview
        {...{ rows, all, archived, select, add, now }}
        available={available.length}
        pending={(id) => queue.pending(id)}
        markAllSeen={() =>
          write(
            db.seenAll(
              rows
                .filter((r) => !r.archived && unread(r) > 0)
                .map((r) => ({ id: r.id, number: r.journal[0]?.number ?? 0 })),
            ),
          )
        }
      />
    )
  }
  return (
    <PreferencesContext.Provider value={prefs}>
      <div class="ledger" data-theme={theme} lang={prefs.lang}>
        <button
          type="button"
          class="launcher"
          title="Alt+U"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-label="CaseLedger"
        >
          <Icon name="logo" />
          CaseLedger {total > 0 && <span class="badge">{total}</span>}
        </button>
        <dialog
          ref={dialog}
          aria-label="CaseLedger"
          onCancel={(e) => {
            e.preventDefault()
            setOpen(false)
          }}
        >
          {open && (
            <ReceiptProvider rows={all} lang={prefs.lang} hide={prefs.hide}>
              <div class="layout">
                <header>
                  <div class="brand">
                    <span class="brandmark">
                      <Icon name="logo" />
                    </span>
                    CaseLedger
                  </div>
                  <div class="line">
                    {all.some((r) => !r.archived) && (
                      <button
                        type="button"
                        class="subtle"
                        disabled={queue.working}
                        onClick={refreshAll}
                        aria-label={t('Refresh all', 'Actualizar todo')}
                      >
                        <Icon name="refresh" />
                        <span>{t('Refresh all', 'Actualizar todo')}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      class="subtle"
                      onClick={() => setPage('report')}
                      disabled={!all.length}
                      aria-label={t('Print & export', 'Imprimir y exportar')}
                    >
                      <Icon name="report" />
                      <span>{t('Print & export', 'Imprimir y exportar')}</span>
                    </button>
                    <button
                      type="button"
                      class="subtle"
                      aria-pressed={prefs.hide}
                      aria-label={
                        prefs.hide
                          ? t('Show private details', 'Mostrar datos privados')
                          : t('Hide private details', 'Ocultar datos privados')
                      }
                      title={
                        prefs.hide
                          ? t('Privacy mode on', 'Modo privado activado')
                          : t('Privacy mode', 'Modo privado')
                      }
                      onClick={() =>
                        write(db.settings.put({ ...prefs, hide: !prefs.hide }, 'prefs'))
                      }
                    >
                      <Icon name={prefs.hide ? 'eyeOff' : 'eye'} />
                    </button>
                    <button
                      type="button"
                      class="subtle"
                      aria-label={t('Settings', 'Preferencias')}
                      onClick={() => setPage('settings')}
                    >
                      <Icon name="settings" />
                    </button>
                    <button
                      type="button"
                      class="subtle"
                      aria-label={t('Close', 'Cerrar')}
                      onClick={() => setOpen(false)}
                    >
                      <Icon name="close" />
                    </button>
                  </div>
                </header>
                <div class="canvas">
                  <aside>
                    <button type="button" class="primary" onClick={add}>
                      <Icon name="add" />
                      {t('Add case', 'Agregar caso')}
                    </button>
                    <div class="rail-nav">
                      <button
                        type="button"
                        class="subtle"
                        aria-pressed={!archived && page === 'home'}
                        onClick={() => navigate({ ...overview, archived: false })}
                      >
                        <Icon name="grid" />
                        {t('All cases', 'Todos')}
                      </button>
                      <button
                        type="button"
                        class="subtle"
                        aria-pressed={archived}
                        onClick={() => navigate({ ...overview, archived: true })}
                      >
                        <Icon name="archive" />
                        {t('Archive', 'Archivo')}
                      </button>
                    </div>
                    {!prefs.hide && groups.length > 0 && (
                      <select
                        aria-label={t('Filter group', 'Filtrar grupo')}
                        value={group}
                        onChange={(e) => navigate({ ...overview, group: e.currentTarget.value })}
                      >
                        <option value="">{t('All groups', 'Todos los grupos')}</option>
                        {groups.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    )}
                    <div class="case-list">
                      {rows.length > 0 && (
                        <div class="rail-label">
                          {t('Receipts', 'Recibos')} <span>{rows.length}</span>
                        </div>
                      )}
                      {rows.map((r) => (
                        <button
                          type="button"
                          key={r.id}
                          class="case-link"
                          aria-pressed={active === r.id && page === 'case'}
                          onClick={() => select(r.id)}
                        >
                          <span
                            class={`rail-dot ${queue.pending(r.id) ? 'pending' : sources.some((k) => r[k].error) ? 'failed' : r.archived ? 'archived' : ''}`}
                          />
                          <span class="rail-name">
                            <Label row={r} index={all.indexOf(r) + 1} />
                            {!prefs.hide && (
                              <small>
                                <Receipt number={r.receipt} />
                              </small>
                            )}
                            {queue.pending(r.id) ? (
                              <small>{t('Checking…', 'Consultando…')}</small>
                            ) : (
                              sources.some((k) => r[k].error) && (
                                <small class="fail">{t('Check failed', 'Error de consulta')}</small>
                              )
                            )}
                          </span>
                          {unread(r) > 0 && <span class="badge">{unread(r)}</span>}
                        </button>
                      ))}
                    </div>
                  </aside>
                  <main ref={main} tabIndex={-1}>
                    {page !== 'home' && (
                      <button type="button" class="subtle back" onClick={() => navigate(overview)}>
                        <Icon name="back" />
                        {t('All cases', 'Todos los casos')}
                      </button>
                    )}
                    {problem && (
                      <div role="alert" class="callout line spread">
                        {problem === 'busy'
                          ? t(
                              'USCIS limited requests. Wait a minute before retrying.',
                              'USCIS limitó las consultas. Espere un minuto.',
                            )
                          : t(
                              'Storage unavailable. Changes may not have been saved. Check site storage and retry.',
                              'Almacenamiento no disponible. Revise el espacio disponible y vuelva a intentarlo.',
                            )}
                        <button type="button" onClick={() => setProblem(undefined)}>
                          <Icon name="close" />
                          {t('Dismiss', 'Cerrar')}
                        </button>
                      </div>
                    )}
                    {view()}
                  </main>
                </div>
                <footer>
                  <span>
                    {t(
                      'Unofficial · Check your USCIS notices',
                      'No oficial · Revise los avisos de USCIS',
                    )}
                  </span>
                  <span class="footer-meta">
                    <span class="footer-status">
                      <Icon name="shield" />
                      {t('This browser only', 'Solo este navegador')} · v{__VERSION__}
                    </span>
                    <a
                      class="footer-link"
                      href={__HOMEPAGE__}
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                      aria-label={t('GitHub repository', 'Repositorio en GitHub')}
                      title={t('Source on GitHub', 'Código fuente en GitHub')}
                    >
                      <Icon name="github" />
                      <span>GitHub</span>
                    </a>
                  </span>
                </footer>
              </div>
            </ReceiptProvider>
          )}
        </dialog>
      </div>
    </PreferencesContext.Provider>
  )
}
