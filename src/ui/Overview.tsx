import { useState } from 'preact/hooks'
import { parseDate, when } from '../domain/dates'
import { type Entry, form, unread } from '../domain/model'
import { sources } from '../domain/schema'
import { actions } from '../domain/summary'
import { Icon, Label, usePrefs } from './common'
import { OfficeBadge, Receipt, ReceiptText } from './Receipt'

export function Overview({
  rows,
  all,
  select,
  add,
  available,
  pending,
  markAllSeen,
  now,
  archived,
}: {
  rows: Entry[]
  all: Entry[]
  select: (id: string) => void
  add: () => void
  available: number
  pending: (id: string) => boolean
  markAllSeen: () => void
  now: Date
  archived: boolean
}) {
  const { t, lang, hide, autoAdd } = usePrefs()
  const [filter, setFilter] = useState<'all' | 'unread' | 'failed'>('all')
  const alerts = archived
    ? []
    : rows.flatMap((row) => actions(row, now).map((a) => ({ ...a, row })))
  const priority = (item: (typeof alerts)[number]) =>
    item.kind === 'action' ? 0 : (parseDate(item.date)?.date.getTime() ?? Number.MAX_SAFE_INTEGER)
  alerts.sort((a, b) => priority(a) - priority(b))
  const labels = {
    action: t('Action required', 'Requiere acción'),
    appointment: t('Appointment', 'Cita'),
    evidence: t('Review evidence request', 'Revise la solicitud de evidencia'),
    inquiry: t('Review inquiry date', 'Revisar fecha de consulta'),
  }
  const changed = rows.filter((r) => unread(r) > 0)
  const unreadTotal = changed.reduce((n, r) => n + unread(r), 0)
  const errors = rows.filter((row) => sources.some((k) => row[k].error))
  const checking = rows.some((row) => pending(row.id))
  const filters = [
    { key: 'all', label: t('All', 'Todos'), rows },
    { key: 'unread', label: t('Unread', 'Sin leer'), rows: changed },
    { key: 'failed', label: t('Check failed', 'Error de consulta'), rows: errors },
  ] as const
  const selected = filters.find((f) => f.key === filter && f.rows.length) ?? filters[0]
  if (!rows.length)
    return (
      <div class="empty">
        <span class="empty-icon">
          <Icon name="inbox" />
        </span>
        <h2>
          {archived
            ? t('No archived cases', 'Sin casos archivados')
            : t('Your case list is empty', 'No hay casos activos')}
        </h2>
        {!archived && (
          <>
            <p>
              {autoAdd
                ? available && !hide
                  ? t(
                      'Use Add case to bring back a removed case or enter a new receipt.',
                      'Use Agregar caso para recuperar un caso eliminado o escribir un recibo nuevo.',
                    )
                  : t(
                      'CaseLedger adds cases as they appear on your myUSCIS page. You can also enter a receipt.',
                      'CaseLedger agrega los casos cuando aparecen en myUSCIS. También puede escribir un recibo.',
                    )
                : t(
                    'Add a receipt or turn on auto-add in Settings.',
                    'Agregue un recibo o active la opción de agregar casos automáticamente en Preferencias.',
                  )}
            </p>
            <button type="button" class="primary" onClick={add}>
              <Icon name="add" />
              {t('Add a case', 'Agregar caso')}
            </button>
          </>
        )}
      </div>
    )
  return (
    <>
      <div class="line spread page-heading">
        <h2>{archived ? t('Archive', 'Archivo') : t('Action center', 'Centro de acción')}</h2>
        <span class="today">
          <Icon name="calendar" />
          {now.toLocaleDateString(lang, { weekday: 'short', month: 'short', day: 'numeric' })}
        </span>
      </div>
      {!archived && (
        <>
          {checking && (
            <div class="clear" role="status">
              <Icon name="refresh" />
              {t('Checking cases with USCIS…', 'Consultando casos con USCIS…')}
            </div>
          )}
          {alerts.length > 0 ? (
            <div class="agenda">
              {alerts.map((a) => {
                const date = parseDate(a.date)
                const code = form(a.row)
                return (
                  <button
                    type="button"
                    class={`alertrow ${a.kind}`}
                    onClick={() => select(a.row.id)}
                  >
                    <span class="glyph">
                      <Icon
                        name={
                          a.kind === 'appointment'
                            ? 'calendar'
                            : a.kind === 'evidence'
                              ? 'report'
                              : a.kind === 'action'
                                ? 'action'
                                : 'clock'
                        }
                      />
                    </span>
                    <span class="alert-title">
                      <strong>{labels[a.kind]}</strong>
                      <small>
                        {!hide && code && a.row.nickname && <>{code} · </>}
                        <Label row={a.row} index={all.indexOf(a.row) + 1} />
                        {!hide &&
                          (a.row.nickname ? (
                            <>
                              {' '}
                              <OfficeBadge number={a.row.receipt} />
                            </>
                          ) : (
                            <>
                              {' '}
                              · <Receipt number={a.row.receipt} />
                            </>
                          ))}
                        {a.stale && t(' · Saved data', ' · Datos guardados')}
                      </small>
                    </span>
                    {date && (
                      <span class="alert-date">
                        <strong>{when(a.date, lang)}</strong>
                        <small>
                          {a.kind === 'appointment'
                            ? date.timed
                              ? date.date.toLocaleTimeString(lang, { timeStyle: 'short' })
                              : t('Time not supplied', 'Hora no indicada')
                            : a.kind === 'evidence'
                              ? t('Reported deadline', 'Fecha indicada')
                              : t('Inquiry date', 'Fecha de consulta')}
                        </small>
                      </span>
                    )}
                    <Icon name="chevron" />
                  </button>
                )
              })}
            </div>
          ) : (
            !checking &&
            !errors.length && (
              <div class="clear">
                <Icon name="check" />
                {t(
                  'No reminders in the saved data. Check official notices for instructions.',
                  'Sin recordatorios en los datos guardados. Consulte los avisos oficiales.',
                )}
              </div>
            )
          )}
          {!!errors.length && (
            <p class="callout">
              {t(
                'Some checks failed. Open a case to retry or review saved data.',
                'Algunas consultas fallaron. Abra un caso para reintentar o revisar los datos.',
              )}
            </p>
          )}
        </>
      )}
      <section class="overview">
        <div class="line spread">
          <h3>
            {t('Case overview', 'Resumen de casos')} <span class="count">{rows.length}</span>
          </h3>
          {!!(changed.length || errors.length) && (
            <div class="line overview-tools">
              {!archived && unreadTotal > 0 && (
                <button type="button" class="subtle mark-all" onClick={markAllSeen}>
                  <Icon name="check" />
                  {t('Mark all seen', 'Marcar todo visto')}
                </button>
              )}
              <div class="filters">
                {filters
                  .filter((f) => f.rows.length)
                  .map((f) => (
                    <button
                      type="button"
                      key={f.key}
                      aria-pressed={f === selected}
                      onClick={() => setFilter(f.key)}
                    >
                      {f.label} {f.key !== 'all' && f.rows.length}
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
        <div class="records">
          {[...selected.rows]
            .sort((a, b) => unread(b) - unread(a))
            .map((row) => {
              const status = row.status.last?.value
              const failed = errors.includes(row)
              const title =
                (lang === 'es' && status?.statusTitleSpanish) ||
                status?.statusTitle ||
                status?.statusTitleSpanish
              return (
                <button
                  type="button"
                  key={row.id}
                  class="overviewrow"
                  onClick={() => select(row.id)}
                >
                  <span class="row-title">
                    <strong>
                      <Label row={row} index={all.indexOf(row) + 1} />
                    </strong>
                    {!hide && (
                      <small>
                        {row.group && `${row.group} · `}
                        <Receipt number={row.receipt} full />
                      </small>
                    )}
                  </span>
                  <span class="row-status">
                    {(!row.status.attemptedAt &&
                      pending(row.id) &&
                      t('Checking…', 'Consultando…')) ||
                      (!hide && title && <ReceiptText text={title} />) ||
                      (row.detail.last?.value.closed === true
                        ? t('Closed', 'Cerrado')
                        : t('View case', 'Ver caso'))}
                    {failed ? (
                      <small class="fail">{t('Incomplete check', 'Consulta incompleta')}</small>
                    ) : (
                      status?.currentActionCodeDate && (
                        <small>{when(status.currentActionCodeDate, lang)}</small>
                      )
                    )}
                  </span>
                  {unread(row) > 0 && <span class="badge">{unread(row)}</span>}
                  <Icon name="chevron" />
                </button>
              )
            })}
        </div>
      </section>
    </>
  )
}
