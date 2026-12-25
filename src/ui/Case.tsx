import { useRef, useState } from 'preact/hooks'
import { calendar, parseDate, relativeDays, stamp, when } from '../domain/dates'
import { deliveryNumbers } from '../domain/delivery'
import { type Entry, type Failure, filed, form, unread } from '../domain/model'
import { matchingNotice, noticesOf, officeLabel, reportedOffice } from '../domain/observations'
import { type Evidence, type Notice, sources } from '../domain/schema'
import { evidenceState } from '../domain/summary'
import { download } from '../services/files'
import type { Raw } from '../services/uscis'
import { CopyButton, Icon, Label, usePrefs } from './common'
import { Documents } from './Documents'
import { Receipt, ReceiptText } from './Receipt'
import { Timeline } from './Timeline'

const reasons: Record<Failure, [string, string]> = {
  unavailable: ['Unavailable for this receipt', 'No disponible para este recibo'],
  restricted: ['Access denied for this account', 'Sin acceso en esta cuenta'],
  network: ['Connection or service error', 'Error de conexión o servicio'],
  busy: [
    'Rate limited · wait before retrying',
    'Demasiadas consultas · espere antes de reintentar',
  ],
  format: ['Unexpected response', 'Respuesta inesperada'],
  empty: ['No information returned', 'No se recibió información'],
}

function Freshness({ row }: { row: Entry }) {
  const { t, lang } = usePrefs()
  const at = row.detail.last?.at
  if (at && sources.every((k) => !row[k].error && row[k].last?.at === at))
    return (
      <details class="fresh">
        <summary>
          <Icon name="check" />
          {t('Checked', 'Revisado')} {stamp(at, lang)}
        </summary>
        <Sources row={row} />
      </details>
    )
  return <Sources row={row} />
}
function Sources({ row }: { row: Entry }) {
  const { lang, t } = usePrefs()
  return (
    <div class="sources">
      {sources.map((key, i) => {
        const s = row[key]
        return (
          <div key={key} class={s.error ? 'fail' : ''}>
            <strong>
              {[t('Details', 'Detalles'), t('Status', 'Estado'), t('Documents', 'Documentos')][i]}
            </strong>
            {s.error && <span>{t(...reasons[s.error])}</span>}
            <span>
              {s.last
                ? (s.error ? t('Saved', 'Guardado') : t('Checked', 'Revisado')) +
                  ' ' +
                  stamp(s.last.at, lang)
                : t('No saved data', 'Sin datos guardados')}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function Delivery({ texts, notice }: { texts: (string | null | undefined)[]; notice?: Notice }) {
  const { hide, t } = usePrefs()
  if (hide) return null
  const links = deliveryNumbers(texts, notice?.trackingNumber, notice?.carrier)
  if (!links.length) return null
  return (
    <div class="delivery">
      {links.map(({ id, url }) => (
        <div class="line spread" key={id}>
          <code>{id}</code>
          <a href={url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
            {t('Track with USPS', 'Rastrear con USPS')} <Icon name="external" />
          </a>
        </div>
      ))}
      <small>
        {t(
          'Opening the link shares the tracking number with USPS.',
          'Al abrir el enlace se comparte el número de rastreo con USPS.',
        )}
      </small>
    </div>
  )
}

function Request({ r, viewNotice }: { r: Evidence; viewNotice?: () => void }) {
  const { lang, t, hide } = usePrefs()
  const states = {
    open: t('No response reported', 'Sin respuesta registrada'),
    recorded: t('Response recorded', 'Respuesta registrada'),
    conflict: t(
      'Conflicting response data · verify with USCIS',
      'Datos contradictorios · verifique con USCIS',
    ),
    expired: t('Marked expired', 'Marcada como vencida'),
    finalized: t('Marked finalized', 'Marcada como finalizada'),
    unknown: t('Response unknown', 'Respuesta desconocida'),
  }
  return (
    <article class="slab request-card">
      <span class="glyph">
        <Icon name="report" />
      </span>
      <h4>
        {!hide && r.actionType ? (
          <ReceiptText text={r.actionType} />
        ) : (
          t('Request for evidence', 'Solicitud de evidencia')
        )}
      </h4>
      <strong>{states[evidenceState(r)]}</strong>
      <p>
        {t('Issued', 'Emitida')} {when(r.generationDate, lang)} ·{' '}
        {t('Reported deadline', 'Fecha límite indicada')} {when(r.expirationDate, lang)}
      </p>
      {r.responseCount != null && (
        <p>
          {t('Responses recorded', 'Respuestas registradas')} · {r.responseCount}
        </p>
      )}
      {r.latestResponseDate && (
        <p>
          {t('Latest response', 'Última respuesta')} · {when(r.latestResponseDate, lang, true)}
        </p>
      )}
      {r.finalized && <small>{t('Finalized', 'Finalizada')} </small>}
      {viewNotice && (
        <button type="button" class="text-link" onClick={viewNotice}>
          <Icon name="report" />
          {t('View matching notice', 'Ver aviso correspondiente')}
        </button>
      )}
      {r.isExpired && <small>{t('Expired', 'Vencida')}</small>}
    </article>
  )
}
function NoticeCard({
  notice: n,
  register,
}: {
  notice: Notice
  register: (el: HTMLElement | null) => void
}) {
  const { lang, t, hide } = usePrefs()
  const date = parseDate(n.appointmentDateTime)
  function save() {
    const data = calendar(n.appointmentDateTime, new Date(), crypto.randomUUID())
    if (data) download('appointment.ics', data, 'text/calendar')
  }
  return (
    <article ref={register} tabIndex={-1} class="slab notice-card">
      <span class="glyph">
        <Icon name={date ? 'calendar' : 'report'} />
      </span>
      <h4>{!hide && n.actionType ? <ReceiptText text={n.actionType} /> : t('Notice', 'Aviso')}</h4>
      <p>
        {t('Issued', 'Emitido')} {when(n.generationDate, lang)}
      </p>
      {!hide && (n.noticeText || n.noticeTextSpanish) && (
        <p>
          <ReceiptText
            text={(lang === 'es' && n.noticeTextSpanish) || n.noticeText || n.noticeTextSpanish}
          />
        </p>
      )}
      <Delivery texts={[n.noticeText, n.noticeTextSpanish, n.actionType]} notice={n} />
      {date && (
        <>
          <strong>
            {t('Appointment', 'Cita')} · {when(n.appointmentDateTime, lang, true)}
          </strong>
          <p>
            {!date.timed
              ? t('Time not supplied', 'Hora no indicada')
              : date.zoned
                ? t('Shown in your local time zone', 'En su zona horaria local')
                : t('Time zone not supplied', 'Zona horaria no indicada')}
          </p>
          <button type="button" onClick={save}>
            {t('Save calendar reminder', 'Guardar recordatorio')}
          </button>
        </>
      )}
    </article>
  )
}

function Details({ row, now }: { row: Entry; now: Date }) {
  const { lang, t, hide } = usePrefs()
  const d = row.detail.last?.value
  const s = row.status.last?.value
  const status =
    (lang === 'es' ? s?.statusTitleSpanish : undefined) || s?.statusTitle || s?.statusTitleSpanish
  const body =
    (lang === 'es' ? s?.statusTextSpanish : undefined) || s?.statusText || s?.statusTextSpanish
  const noticeRefs = useRef(new Map<Notice, HTMLElement>())
  const snapshot = noticesOf(row)
  const notices = snapshot?.value ?? []
  function goToNotice(notice: Notice) {
    const el = noticeRefs.current.get(notice)
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'center' })
  }
  const filedAt = filed(row)
  const filedAge = relativeDays(filedAt, lang, now)
  const updatedAt = d?.updatedAtTimestamp ?? d?.updatedAt ?? s?.modifiedDate
  const updatedAge = relativeDays(updatedAt, lang, now)
  const yes = (v?: boolean | null) =>
    v == null ? t('Unknown', 'Desconocido') : v ? t('Yes', 'Sí') : t('No', 'No')
  const { office, saved } = reportedOffice(row)
  const facts = [
    [t('Filed', 'Presentado'), [when(filedAt, lang), filedAge].filter(Boolean).join(' · ')],
    [
      saved
        ? t('Last known office', 'Última oficina conocida')
        : t('Reported jurisdiction', 'Jurisdicción indicada'),
      (!hide && officeLabel(office)) || '—',
    ],
    [t('Action required', 'Requiere acción'), yes(d?.actionRequired)],
    [t('Closed', 'Cerrado'), yes(d?.closed)],
    [
      t('Record updated', 'Registro actualizado'),
      [when(updatedAt, lang, true), updatedAge].filter(Boolean).join(' · '),
    ],
    [t('Filing channel', 'Canal de presentación'), (!hide && d?.elisChannelType) || '—'],
    [
      t('Premium processing', 'Procesamiento prioritario'),
      yes(d?.isPremiumProcessed ?? s?.isPremiumProcessed),
    ],
    [t('Premium refund', 'Reembolso prioritario'), yes(s?.isPremiumRefunded)],
  ]
  return (
    <>
      {s && !hide && (
        <section class="status">
          <span class="kicker">
            <Icon name="layers" />
            {t('USCIS status', 'Estado de USCIS')}{' '}
            {s.currentActionCodeDate && ` · ${when(s.currentActionCodeDate, lang)}`}
          </span>
          <h3>
            <ReceiptText text={status} />
          </h3>
          {body && (
            <p>
              <ReceiptText text={body} />
            </p>
          )}
          {lang === 'en' && s.statusTextSpanish && (
            <details>
              <summary>Español</summary>
              <p lang="es">
                <ReceiptText text={s.statusTitleSpanish} /> ·{' '}
                <ReceiptText text={s.statusTextSpanish} />
              </p>
            </details>
          )}
          {lang === 'es' && s.statusText && (
            <details>
              <summary>English</summary>
              <p lang="en">
                <ReceiptText text={s.statusTitle} /> · <ReceiptText text={s.statusText} />
              </p>
            </details>
          )}
          <Delivery texts={[s.statusText, s.statusTextSpanish]} />
        </section>
      )}
      {hide && (
        <p>
          {t(
            'Free text and identifiers are hidden.',
            'El texto libre y los identificadores están ocultos.',
          )}
        </p>
      )}
      {d?.actionRequired === true && (
        <p class="callout">
          {t(
            'USCIS reports action required. Check your official notices.',
            'USCIS indica que se requiere acción. Revise los avisos oficiales.',
          )}
        </p>
      )}
      {!!(notices.length || d?.evidenceRequests?.length) && (
        <section>
          <h3>{t('Notices & evidence', 'Avisos y evidencia')}</h3>
          <p>
            {t(
              'Verify dates, time and instructions on the official notice.',
              'Verifique las fechas, la hora y las instrucciones en el aviso oficial.',
            )}
          </p>
          {snapshot && !d?.notices && (
            <p class="callout">
              {t('Notice list unavailable. Saved', 'Avisos no disponibles. Guardados')}{' '}
              {stamp(snapshot.at, lang)}
            </p>
          )}
          <div class="notice-grid">
            {d?.evidenceRequests?.map((r) => {
              const match = matchingNotice(r, notices)
              return <Request r={r} viewNotice={match ? () => goToNotice(match) : undefined} />
            })}
            {notices.map((n) => (
              <NoticeCard
                notice={n}
                register={(el) => {
                  if (el) noticeRefs.current.set(n, el)
                  else noticeRefs.current.delete(n)
                }}
              />
            ))}
          </div>
        </section>
      )}
      <section>
        <h3>{t('Case facts', 'Datos del caso')}</h3>
        <dl class="facts">
          {facts.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p>
          {t(
            'A record update alone does not identify a decision.',
            'Una actualización por sí sola no indica una decisión.',
          )}
        </p>
        <a
          href="https://egov.uscis.gov/processing-times/"
          referrerPolicy="no-referrer"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('Check USCIS processing times', 'Consultar los tiempos de USCIS')} ↗
        </a>
        {row.inquiry && (
          <p>
            {t('Inquiry reminder', 'Recordatorio de consulta')} · {when(row.inquiry, lang)}
          </p>
        )}
      </section>
    </>
  )
}

export function Case({
  row,
  index,
  now,
  raw,
  pending,
  retry,
  edit,
  remove,
  archive,
  seen,
}: {
  row: Entry
  index: number
  now: Date
  raw?: Raw
  pending: boolean
  retry: () => void
  edit: () => void
  remove: () => void
  archive: () => void
  seen: () => void
}) {
  const [tab, setTab] = useState(0)
  const { hide, t } = usePrefs()
  const tabs = [
    t('Overview', 'Resumen'),
    t('Timeline', 'Cronología'),
    t('Documents', 'Documentos'),
    t('Source data', 'Datos de origen'),
  ]
  const errors = sources.filter((k) => row[k].error)
  const missing =
    errors.length > 0 && !row.detail.last && !row.status.last && !row.documents.last?.value.length
  const count = unread(row)
  return (
    <>
      <div class="line spread">
        <div class="case-heading">
          {!hide && (
            <div class="line receipt-line">
              {row.nickname && form(row) && <span class="form-code">{form(row)}</span>}
              <Receipt number={row.receipt} full copyable />
            </div>
          )}
          <h2>
            <Label row={row} index={index} />
          </h2>
          {!hide && <div class="muted">{row.detail.last?.value.formName}</div>}
        </div>
        {count > 0 && (
          <button type="button" onClick={seen}>
            <Icon name="check" />
            {t('Mark seen', 'Marcar visto')} ({count})
          </button>
        )}
      </div>
      <div class="line tools">
        {!row.archived && (
          <button type="button" class="primary" disabled={pending} onClick={retry}>
            <Icon name="refresh" />
            {pending
              ? t('Checking…', 'Consultando…')
              : errors.length
                ? t('Retry', 'Reintentar')
                : t('Refresh', 'Actualizar')}
          </button>
        )}
        <button type="button" onClick={edit}>
          <Icon name="edit" />
          {t('Edit', 'Editar')}
        </button>
        <button type="button" onClick={archive}>
          <Icon name="archive" />
          {row.archived ? t('Restore', 'Restaurar') : t('Archive', 'Archivar')}
        </button>
        <button type="button" class="danger" onClick={remove}>
          <Icon name="trash" />
          {t('Remove', 'Eliminar')}
        </button>
      </div>
      {missing ? (
        <section class="failure">
          <div role="status">
            <span class="glyph">
              <Icon name="action" />
            </span>
            <div>
              <h3>{t('Could not retrieve this case', 'No se pudo obtener el caso')}</h3>
              <p>
                {row.detail.error === 'restricted'
                  ? t(
                      'This signed-in account does not have access to this receipt. Only add receipts from your own account, or remove this entry without affecting USCIS.',
                      'Esta cuenta no tiene acceso a este recibo. Agregue solo recibos de su propia cuenta, o elimine esta entrada sin afectar a USCIS.',
                    )
                  : t(
                      'Check the receipt number or try again later. You can remove this entry without affecting your USCIS case.',
                      'Revise el número de recibo o inténtelo más tarde. Puede eliminar esta entrada sin afectar su caso de USCIS.',
                    )}
              </p>
            </div>
          </div>
          <details>
            <summary>{t('Check details', 'Detalles de la consulta')}</summary>
            <Sources row={row} />
          </details>
        </section>
      ) : (
        <>
          {!!errors.length && (
            <p role="status" class="callout">
              {t(
                'Some information is unavailable. Saved values may be out of date.',
                'Faltan datos. Los valores guardados pueden estar desactualizados.',
              )}
            </p>
          )}
          <Freshness row={row} />
        </>
      )}
      {(!missing || row.journal.length > 0) && (
        <>
          <nav class="tabs">
            {tabs.map((name, i) =>
              i === 3 && hide ? null : (
                <button
                  type="button"
                  key={name}
                  aria-label={name}
                  aria-pressed={tab === i}
                  onClick={() => setTab(i)}
                >
                  {name}
                  {i === 2 && row.documents.last && (
                    <span class="count">{row.documents.last.value.length}</span>
                  )}
                </button>
              ),
            )}
          </nav>
          {tab === 0 && !missing && <Details row={row} now={now} />}
          {tab === 1 && <Timeline row={row} />}
          {tab === 2 && <Documents row={row} />}
          {tab === 3 && !hide && (
            <>
              <p>
                {t(
                  'Private responses from this tab’s latest check. Extra fields stay in memory only.',
                  'Respuestas privadas de la última consulta en esta pestaña. Los campos adicionales solo se conservan en memoria.',
                )}
              </p>
              {!raw && (
                <p>
                  {t('Refresh to view source data.', 'Actualice para ver los datos de origen.')}
                </p>
              )}
              {sources.map((k) => {
                const text = raw?.[k] ? JSON.stringify(raw[k], null, 2) : undefined
                return (
                  text && (
                    <details key={k} class="source-json">
                      <summary>{k}</summary>
                      <div class="source-tools">
                        <CopyButton
                          value={text}
                          label={t('Copy JSON', 'Copiar JSON')}
                          copiedLabel={t('Copied', 'Copiado')}
                          text={t('Copy JSON', 'Copiar JSON')}
                          class="copy-json"
                        />
                      </div>
                      <pre>{text}</pre>
                    </details>
                  )
                )
              })}
            </>
          )}
        </>
      )}
    </>
  )
}
