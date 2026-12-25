import { useRef } from 'preact/hooks'
import { calendar, parseDate, relativeDays, stamp, when } from '../domain/dates'
import { deliveryNumbers } from '../domain/delivery'
import { type Entry, type Failure, filed } from '../domain/model'
import { matchingNotice, noticesOf, officeLabel, reportedOffice } from '../domain/observations'
import { type Evidence, type Notice, sources } from '../domain/schema'
import { evidenceState } from '../domain/summary'
import { download } from '../services/files'
import { Icon, usePrefs } from './common'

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

export function Freshness({ row }: { row: Entry }) {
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

export function Sources({ row }: { row: Entry }) {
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
        {!hide && r.actionType ? r.actionType : t('Request for evidence', 'Solicitud de evidencia')}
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
      <h4>{!hide && n.actionType ? n.actionType : t('Notice', 'Aviso')}</h4>
      <p>
        {t('Issued', 'Emitido')} {when(n.generationDate, lang)}
      </p>
      {!hide && (n.noticeText || n.noticeTextSpanish) && (
        <p>{(lang === 'es' && n.noticeTextSpanish) || n.noticeText || n.noticeTextSpanish}</p>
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

export function Details({ row, now }: { row: Entry; now: Date }) {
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
          <h3>{status}</h3>
          {body && <p>{body}</p>}
          {lang === 'en' && s.statusTextSpanish && (
            <details>
              <summary>Español</summary>
              <p lang="es">
                {s.statusTitleSpanish} · {s.statusTextSpanish}
              </p>
            </details>
          )}
          {lang === 'es' && s.statusText && (
            <details>
              <summary>English</summary>
              <p lang="en">
                {s.statusTitle} · {s.statusText}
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
