import { type Entry, unread } from '../domain/model'
import { sources } from '../domain/schema'
import { Icon, Label, usePrefs } from './common'
import { Receipt } from './Receipt'

export function Header({
  canRefresh,
  working,
  refreshAll,
  togglePrivacy,
  openSettings,
  close,
}: {
  canRefresh: boolean
  working: boolean
  refreshAll: () => void
  togglePrivacy: () => void
  openSettings: () => void
  close: () => void
}) {
  const { t, hide } = usePrefs()
  return (
    <header>
      <div class="brand">
        <span class="brandmark">
          <Icon name="logo" />
        </span>
        CaseLedger
      </div>
      <div class="line">
        {canRefresh && (
          <button
            type="button"
            class="subtle"
            disabled={working}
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
          aria-pressed={hide}
          aria-label={
            hide
              ? t('Show private details', 'Mostrar datos privados')
              : t('Hide private details', 'Ocultar datos privados')
          }
          title={
            hide ? t('Privacy mode on', 'Modo privado activado') : t('Privacy mode', 'Modo privado')
          }
          onClick={togglePrivacy}
        >
          <Icon name={hide ? 'eyeOff' : 'eye'} />
        </button>
        <button
          type="button"
          class="subtle"
          aria-label={t('Settings', 'Preferencias')}
          onClick={openSettings}
        >
          <Icon name="settings" />
        </button>
        <button type="button" class="subtle" aria-label={t('Close', 'Cerrar')} onClick={close}>
          <Icon name="close" />
        </button>
      </div>
    </header>
  )
}

export function Sidebar({
  all,
  rows,
  groups,
  group,
  archived,
  page,
  active,
  pending,
  add,
  showAll,
  showArchived,
  setGroup,
  select,
}: {
  all: Entry[]
  rows: Entry[]
  groups: string[]
  group: string
  archived: boolean
  page: string
  active?: string
  pending: (id: string) => boolean
  add: () => void
  showAll: () => void
  showArchived: () => void
  setGroup: (group: string) => void
  select: (id: string) => void
}) {
  const { t, hide } = usePrefs()
  return (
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
          onClick={showAll}
        >
          <Icon name="grid" />
          {t('All cases', 'Todos')}
        </button>
        <button type="button" class="subtle" aria-pressed={archived} onClick={showArchived}>
          <Icon name="archive" />
          {t('Archive', 'Archivo')}
        </button>
      </div>
      {!hide && groups.length > 0 && (
        <span class="select-wrap">
          <select
            aria-label={t('Filter group', 'Filtrar grupo')}
            value={group}
            onChange={(e) => setGroup(e.currentTarget.value)}
          >
            <option value="">{t('All groups', 'Todos los grupos')}</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <Icon name="chevronDown" />
        </span>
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
              class={`rail-dot ${pending(r.id) ? 'pending' : sources.some((k) => r[k].error) ? 'failed' : r.archived ? 'archived' : ''}`}
            />
            <span class="rail-name">
              <Label row={r} index={all.indexOf(r) + 1} />
              {!hide && (
                <small>
                  <Receipt number={r.receipt} />
                </small>
              )}
              {pending(r.id) ? (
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
  )
}

export function Footer() {
  const { t } = usePrefs()
  return (
    <footer>
      <span>
        {t('Unofficial · Check your USCIS notices', 'No oficial · Revise los avisos de USCIS')}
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
  )
}
