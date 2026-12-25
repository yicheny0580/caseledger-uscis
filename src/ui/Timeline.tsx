import { useEffect, useMemo, useState } from 'preact/hooks'
import { type DateValue, type Locale, parseDate, stamp, when } from '../domain/dates'
import { label } from '../domain/fields'
import { fieldText } from '../domain/labels'
import type { Entry } from '../domain/model'
import { type ShareZone, shareTimeline, shareZones } from '../domain/share'
import { type EventTime, type TimelineRow, timeline } from '../domain/timeline'
import { CopyButton, Icon, usePrefs } from './common'

function precise(value: DateValue, lang: Locale) {
  const parsed = parseDate(value)
  return parsed?.timed
    ? parsed.date.toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'medium' })
    : when(value, lang)
}

function EventStamp({ time }: { time: EventTime }) {
  const { t, lang } = usePrefs()
  const parsed = parseDate(time.value)
  if (!parsed) return null
  const labels = {
    date: parsed.timed ? t('Event time', 'Hora del evento') : t('Event date', 'Fecha del evento'),
    recorded: t('Recorded', 'Registrado'),
    updated: t('Record updated', 'Registro actualizado'),
    recordedAndUpdated: t('Recorded and updated', 'Registrado y actualizado'),
  }
  const zoned = parsed.timed && parsed.zoned
  const local = zoned
    ? parsed.date.toLocaleString(lang, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        timeZoneName: 'short',
      })
    : precise(time.value, lang)
  const utc = parsed.date.toISOString()
  return (
    <span class="event-stamp" data-time={time.kind}>
      {labels[time.kind]}
      <span class="stamp-separator"> · </span>
      <time title={time.value} dateTime={zoned ? utc : parsed.timed ? undefined : parsed.day}>
        {local}
      </time>
      {zoned && utc.slice(0, 10) !== parsed.day && (
        <span class="utc-time">
          {parsed.date.toLocaleString(lang, {
            timeZone: 'UTC',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hourCycle: 'h23',
          })}{' '}
          UTC
        </span>
      )}
    </span>
  )
}

function Item({ item }: { item: TimelineRow }) {
  const { t, lang, hide } = usePrefs()
  const observed = item.observedAt != null
  const [latest, ...earlier] = item.eventTimes ?? []
  const seen =
    item.firstSeenAt != null
      ? [
          t('First seen by CaseLedger', 'Detectado por CaseLedger'),
          stamp(item.firstSeenAt, lang),
        ].join(' ')
      : undefined
  const date =
    item.observedAt != null
      ? stamp(item.observedAt, lang)
      : parseDate(item.date)
        ? precise(item.date, lang)
        : t('Date not supplied', 'Sin fecha indicada')
  const fields = item.fields ?? []
  return (
    <li data-kind={item.kind} data-observed={observed}>
      <div class="line timeline-meta">
        {latest ? (
          <EventStamp time={latest} />
        ) : seen ? (
          <span>{seen}</span>
        ) : (
          <span>
            {observed ? t('Observed', 'Detectado') : 'USCIS'} · {date}
          </span>
        )}
        <span class="timeline-type">{item.type}</span>
        {item.unread && <span class="badge">{t('New', 'Nuevo')}</span>}
      </div>
      <h4>
        {item.title}
        {!hide && item.code && (
          <>
            {' '}
            <code>{item.code}</code>
          </>
        )}
      </h4>
      {!hide && item.description && <p class="timeline-value">{item.description}</p>}
      {!hide && item.office && (
        <p>
          {t('Reported office', 'Oficina indicada')} · {item.office}
        </p>
      )}
      {earlier.map((time) => (
        <small key={time.kind}>
          <EventStamp time={time} />
        </small>
      ))}
      {item.kind === 'event' && !parseDate(item.date) && (
        <small>{t('Event date not supplied', 'Sin fecha del evento')}</small>
      )}
      {item.previous && <small>{t('From an earlier check', 'De una consulta anterior')}</small>}
      {!hide && (!!fields.length || item.change?.recordId || seen) && (
        <details>
          <summary>
            {observed
              ? t('Change details', 'Detalles del cambio')
              : t('Record details', 'Detalles del registro')}
          </summary>
          {latest && seen && <small>{seen}</small>}
          <dl>
            {item.titleSource && (
              <div>
                <dt>{t('Title source', 'Origen del título')}</dt>
                <dd>
                  {item.titleSource === 'status'
                    ? t(
                        'CaseLedger used the title of a case status with the same event code.',
                        'CaseLedger usó el título de un estado del caso con el mismo código de evento.',
                      )
                    : t('NIEM event code dictionary', 'Diccionario de códigos de eventos NIEM')}
                </dd>
              </div>
            )}
            {item.change?.recordId && !fields.some((f) => f.key === 'eventId') && (
              <div>
                <dt>{label('eventId', lang)}</dt>
                <dd>{item.change.recordId}</dd>
              </div>
            )}
            {fields.map((f) => (
              <div key={f.key}>
                <dt>{label(f.key, lang)}</dt>
                <dd>
                  {fieldText(f, lang)}
                  {observed && f.before != null && f.after == null && (
                    <span class="muted"> · {t('No longer listed', 'Ya no figura')}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
    </li>
  )
}

type Filter = 'all' | 'changes' | 'events' | 'offices'
export function Timeline({ row, now }: { row: Entry; now: Date }) {
  const { t, lang, hide } = usePrefs()
  const [filter, setFilter] = useState<Filter>('all')
  const [sharing, setSharing] = useState(false)
  const [zone, setZone] = useState<ShareZone>('UTC')
  const items = useMemo(() => timeline(row, lang), [row, lang])
  const shared = useMemo(
    () => (sharing && !hide ? shareTimeline(row, { lang, zone, now }) : ''),
    [sharing, hide, row, lang, zone, now],
  )
  useEffect(() => {
    if (!sharing || hide) return
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      document.removeEventListener('keydown', onKey, true)
      setSharing(false)
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [sharing, hide])
  // Keep the existing privacy boundary. Only change labels and local check
  // times are safe to display when the account records are concealed.
  const changes = items.filter((item) => item.change)
  const filters = [
    { key: 'all', name: t('All', 'Todos'), rows: items },
    { key: 'changes', name: t('Changes', 'Cambios'), rows: changes },
    {
      key: 'events',
      name: t('Events', 'Eventos'),
      rows: items.filter((item) => item.kind === 'event'),
    },
    {
      key: 'offices',
      name: t('Offices', 'Oficinas'),
      rows: items.filter((item) => item.kind === 'office'),
    },
  ] as const
  const current = filters.find((f) => f.key === filter) ?? filters[0]
  const visible = hide ? changes : current.rows
  return (
    <section class="history">
      <div class="line spread">
        <h3>{t('Case timeline', 'Cronología del caso')}</h3>
        {!hide && (
          <div class="line timeline-actions">
            <button
              type="button"
              class="subtle share-toggle"
              aria-expanded={sharing}
              aria-pressed={sharing}
              onClick={() => setSharing((v) => !v)}
            >
              <Icon name="share" />
              {t('Share timeline', 'Compartir cronología')}
            </button>
            <div class="filters timeline-filters">
              {filters.map((f) => (
                <button
                  type="button"
                  key={f.key}
                  aria-pressed={f === current}
                  onClick={() => setFilter(f.key)}
                >
                  {f.name} <span>{f.rows.length}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {sharing && !hide && (
        <div class="share-backdrop">
          <button
            type="button"
            class="share-dismiss"
            tabIndex={-1}
            aria-label={t('Dismiss share preview', 'Cerrar vista previa')}
            onClick={() => setSharing(false)}
          />
          <section class="share-popover" aria-label={t('Share timeline', 'Compartir cronología')}>
            <div class="line spread share-head">
              <h4>{t('Share timeline', 'Compartir cronología')}</h4>
              <div class="line share-controls">
                <label class="share-zone">
                  <span>{t('Time zone', 'Zona horaria')}</span>
                  <span class="select-wrap">
                    <select
                      value={zone}
                      onChange={(e) => setZone(e.currentTarget.value as ShareZone)}
                    >
                      {shareZones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {t(z.label[0], z.label[1])}
                        </option>
                      ))}
                    </select>
                    <Icon name="chevronDown" />
                  </span>
                </label>
                <button
                  type="button"
                  class="subtle share-close"
                  aria-label={t('Close share preview', 'Cerrar vista previa')}
                  onClick={() => setSharing(false)}
                >
                  <Icon name="close" />
                </button>
              </div>
            </div>
            <pre class="share-preview">{shared}</pre>
            <div class="line spread share-foot">
              <small>
                {t(
                  'Receipt numbers, names, filenames, free text, and internal IDs are omitted.',
                  'Se omiten números de recibo, nombres, archivos, texto libre e identificadores internos.',
                )}
              </small>
              <CopyButton
                value={shared}
                label={t('Copy timeline', 'Copiar cronología')}
                copiedLabel={t('Copied', 'Copiado')}
                text={t('Copy', 'Copiar')}
                class="primary share-copy"
              />
            </div>
          </section>
        </div>
      )}
      <p class="timeline-help">
        {hide
          ? t(
              'Privacy mode shows only change labels and check times.',
              'El modo privado solo muestra los tipos y las horas de los cambios.',
            )
          : filter === 'offices'
            ? t(
                'Dates show when CaseLedger detected each office change. A change alone cannot confirm a physical transfer.',
                'Las fechas indican cuándo CaseLedger detectó cada cambio de oficina. Un cambio por sí solo no confirma un traslado físico.',
              )
            : filter === 'events'
              ? t(
                  'Events are sorted by the latest USCIS activity. A record can be added or updated after the event occurred.',
                  'Los eventos se ordenan por la actividad más reciente de USCIS. El registro puede crearse o actualizarse después del evento.',
                )
              : t(
                  'USCIS dates come from your records. “Observed” is when CaseLedger saw a change in this browser.',
                  'Las fechas de USCIS provienen de sus registros. “Detectado” indica cuándo CaseLedger observó un cambio en este navegador.',
                )}
      </p>
      {visible.length > 0 ? (
        <ol class="timeline" key={hide ? 'private' : filter}>
          {visible.map((item) => (
            <Item item={item} />
          ))}
        </ol>
      ) : (
        <div class="timeline-empty">
          <Icon name="clock" />
          {hide || filter === 'changes'
            ? t(
                'Changes appear after a later successful check.',
                'Los cambios aparecen tras otra consulta correcta.',
              )
            : filter === 'offices'
              ? t('No office changes detected.', 'No se han detectado cambios de oficina.')
              : t('No records available yet.', 'Aún no hay registros disponibles.')}
        </div>
      )}
    </section>
  )
}
