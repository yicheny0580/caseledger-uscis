import { useMemo, useState } from 'preact/hooks'
import { type DateValue, type Locale, parseDate, stamp, when } from '../domain/dates'
import { label } from '../domain/fields'
import { fieldText } from '../domain/labels'
import type { Entry } from '../domain/model'
import { type TimelineRow, timeline } from '../domain/timeline'
import { Icon, usePrefs } from './common'
import { ReceiptText } from './Receipt'

function precise(value: DateValue, lang: Locale) {
  const parsed = parseDate(value)
  return parsed?.timed
    ? parsed.date.toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'medium' })
    : when(value, lang)
}

function Item({ item }: { item: TimelineRow }) {
  const { t, lang, hide } = usePrefs()
  const observed = item.observedAt != null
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
        <span>
          {observed ? t('Observed', 'Detectado') : 'USCIS'} · {date}
        </span>
        <span class="timeline-type">{item.type}</span>
        {item.unread && <span class="badge">{t('New', 'Nuevo')}</span>}
      </div>
      <h4>
        {hide ? item.title : <ReceiptText text={item.title} literal={item.kind === 'document'} />}
        {!hide && item.code && (
          <>
            {' '}
            <code>{item.code}</code>
          </>
        )}
      </h4>
      {!hide && item.description && (
        <p class="timeline-value">
          <ReceiptText text={item.description} literal={!!item.change?.document} />
        </p>
      )}
      {!hide && item.office && (
        <p>
          {t('Reported office', 'Oficina indicada')} · {item.office}
        </p>
      )}
      {item.firstSeenAt != null && (
        <small>
          {t('First seen by CaseLens', 'Detectado por CaseLens')} {stamp(item.firstSeenAt, lang)}
        </small>
      )}
      {item.previous && <small>{t('From an earlier check', 'De una consulta anterior')}</small>}
      {(item.recorded || item.updated) && (
        <small>
          {[
            item.recorded && [t('Recorded', 'Registrado'), precise(item.recorded, lang)].join(' '),
            item.updated && [t('Updated', 'Actualizado'), precise(item.updated, lang)].join(' '),
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
      )}
      {!hide && (!!fields.length || item.change?.recordId) && (
        <details>
          <summary>
            {observed
              ? t('Change details', 'Detalles del cambio')
              : t('Record details', 'Detalles del registro')}
          </summary>
          <dl>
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
                  <ReceiptText text={fieldText(f, lang)} literal={f.key === 'fileName'} />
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
export function Timeline({ row }: { row: Entry }) {
  const { t, lang, hide } = usePrefs()
  const [filter, setFilter] = useState<Filter>('all')
  const items = useMemo(() => timeline(row, lang), [row, lang])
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
      rows: items.filter((item) => item.kind === 'office' || item.office),
    },
  ] as const
  const current = filters.find((f) => f.key === filter) ?? filters[0]
  const visible = hide ? changes : current.rows
  return (
    <section class="history">
      <div class="line spread">
        <h3>{t('Case timeline', 'Cronología del caso')}</h3>
        {!hide && (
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
        )}
      </div>
      <p class="timeline-help">
        {hide
          ? t(
              'Privacy mode shows only change labels and check times.',
              'El modo privado solo muestra los tipos y las horas de los cambios.',
            )
          : filter === 'offices'
            ? t(
                'Each observation shows the jurisdiction reported at that check. A change alone cannot confirm a physical transfer.',
                'Cada consulta muestra la jurisdicción indicada. Un cambio por sí solo no confirma un traslado físico.',
              )
            : filter === 'events'
              ? t(
                  'Every occurrence is shown. Check the record details for exact timestamps and IDs. Codes alone do not indicate a decision.',
                  'Se muestra cada evento. Consulte los detalles para ver las fechas exactas y los ID. Los códigos por sí solos no indican una decisión.',
                )
              : t(
                  'USCIS dates come from your records. “Observed” is when CaseLens saw a change in this browser.',
                  'Las fechas de USCIS provienen de sus registros. “Detectado” indica cuándo CaseLens observó un cambio en este navegador.',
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
              ? t('No office has been reported yet.', 'Aún no se ha indicado ninguna oficina.')
              : t('No records available yet.', 'Aún no hay registros disponibles.')}
        </div>
      )}
    </section>
  )
}
