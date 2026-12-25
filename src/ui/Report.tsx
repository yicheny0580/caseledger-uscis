import { render } from 'preact'
import { useState } from 'preact/hooks'
import { type Locale, stamp, when } from '../domain/dates'
import { changeLabels, describeChange } from '../domain/labels'
import type { Entry } from '../domain/model'
import { report } from '../domain/report'
import { language } from '../domain/summary'
import { download } from '../services/files'
import { usePrefs } from './common'
import { Receipt, ReceiptProvider, ReceiptText } from './Receipt'

function Preview({
  data,
  full,
  lang,
}: {
  data: ReturnType<typeof report>
  full: boolean
  lang: Locale
}) {
  const t = language(lang)
  const es = lang === 'es'
  const bool = (v: boolean | null | undefined) => (v == null ? '—' : v ? (es ? 'Sí' : 'Yes') : 'No')
  return (
    <section class="preview">
      <h2>CaseLedger · {es ? 'Resumen no oficial' : 'Unofficial case report'}</h2>
      <p>
        {full
          ? es
            ? 'Registro privado'
            : 'Private record'
          : es
            ? 'Resumen protegido · se omiten identificadores y texto libre'
            : 'Masked summary · identifiers and free text omitted'}
      </p>
      {data.map((row) => (
        <article key={row.case}>
          <h3>
            {es ? 'Caso' : 'Case'} {row.case} · {row.form || '—'}
          </h3>
          <p>
            {es ? 'Presentación' : 'Filed'} {row.filed || '—'} ·{' '}
            {es ? 'Requiere acción' : 'Action required'} {bool(row.actionRequired)} ·{' '}
            {es ? 'Cerrado' : 'Closed'} {bool(row.closed)}
          </p>
          <p>
            {es ? 'Avisos' : 'Notices'} {row.notices ?? '—'} ·{' '}
            {es ? 'Solicitudes de evidencia' : 'Evidence requests'} {row.evidenceRequests ?? '—'} ·{' '}
            {es ? 'Documentos' : 'Documents'} {row.documents ?? '—'}
          </p>
          {row.sources.map((s, i) => (
            <div key={s.name}>
              {(es ? ['Detalles', 'Estado', 'Documentos'] : ['Details', 'Status', 'Documents'])[i]}{' '}
              · {s.lastSuccess ?? '—'} {!s.available && (es ? '(sin actualizar)' : '(unavailable)')}
            </div>
          ))}
          {'record' in row && (
            <>
              <h4>
                {row.record.nickname} <Receipt number={row.record.receipt} full />
              </h4>
              <p>
                {row.record.group} {row.record.details?.formName}
              </p>
              {row.record.status && (
                <>
                  <strong>
                    <ReceiptText
                      text={
                        (es && row.record.status.statusTitleSpanish) ||
                        row.record.status.statusTitle
                      }
                    />
                  </strong>
                  <p>
                    <ReceiptText
                      text={
                        (es && row.record.status.statusTextSpanish) || row.record.status.statusText
                      }
                    />
                  </p>
                </>
              )}
              {row.record.savedNotices && (
                <p>
                  {t('Saved notices', 'Avisos guardados')} ·{' '}
                  {stamp(row.record.savedNotices.at, lang)}
                </p>
              )}
              {(row.record.details?.notices ?? row.record.savedNotices?.value)?.map((n) => (
                <p>
                  <ReceiptText text={n.actionType || t('Notice', 'Aviso')} /> ·{' '}
                  {when(n.generationDate, lang)}
                  {n.appointmentDateTime && (
                    <>
                      {' '}
                      · {t('Appointment', 'Cita')} {when(n.appointmentDateTime, lang, true)}
                    </>
                  )}
                </p>
              ))}
              {row.record.details?.evidenceRequests?.map((r) => (
                <p>
                  <ReceiptText text={r.actionType || t('Evidence', 'Evidencia')} /> ·{' '}
                  {t('Reported deadline', 'Fecha límite indicada')} {when(r.expirationDate, lang)}
                  {r.latestResponseDate && (
                    <>
                      {' '}
                      · {t('Latest response', 'Última respuesta')}{' '}
                      {when(r.latestResponseDate, lang)}
                    </>
                  )}
                </p>
              ))}
              {row.record.documents?.map((d) => (
                <p>
                  {when(d.createDate, lang)} · <ReceiptText text={d.type} /> ·{' '}
                  <ReceiptText text={d.fileName} literal />
                </p>
              ))}
              {row.record.events.map(({ event, firstSeenAt }) => (
                <p>
                  {event.eventCode} ·{' '}
                  {when(event.eventTimestamp ?? event.eventDateTime, lang, true)} ·{' '}
                  {t('First seen by CaseLedger', 'Detectado por CaseLedger')}{' '}
                  {stamp(firstSeenAt, lang)}
                </p>
              ))}
              {row.record.initialOffice && (
                <p>
                  {t('First reported office', 'Primera oficina indicada')} ·{' '}
                  {row.record.initialOffice.value} · {stamp(row.record.initialOffice.at, lang)}
                </p>
              )}
              {row.record.history.map((b) => (
                <div key={b.number}>
                  <h4>{stamp(b.at, lang)}</h4>
                  {b.changes.map((change) => (
                    <p>
                      {t(...changeLabels[change.kind])} ·{' '}
                      <ReceiptText text={describeChange(change, lang)} />
                    </p>
                  ))}
                </div>
              ))}
            </>
          )}
        </article>
      ))}
    </section>
  )
}

export function Report({ rows, selected }: { rows: Entry[]; selected?: string }) {
  const { t, lang, hide } = usePrefs()
  const [full, setFull] = useState(false)
  const [all, setAll] = useState(!selected)
  const [blocked, setBlocked] = useState(false)
  const scoped = rows.filter((row) => all || row.id === selected)
  const data = report(scoped, full && !hide)
  const preview = (
    <ReceiptProvider rows={scoped} lang={lang} hide={hide || !full}>
      <Preview data={data} full={full && !hide} lang={lang} />
    </ReceiptProvider>
  )
  function print() {
    // Keep the source USCIS document completely outside the print tree.
    const win = window.open('about:blank', '_blank')
    if (!win) return setBlocked(true)
    win.opener = null
    win.document.title = 'CaseLedger'
    win.document.documentElement.lang = lang
    const style = win.document.createElement('style')
    style.textContent = `
      body { font: 11pt/1.5 system-ui; max-width: 50em; margin: 2em auto }
      article { border-top: 1px solid #888; padding: 1em 0; overflow-wrap: anywhere }
      h3, h4 { break-after: avoid }
      p { margin: 4pt 0 }
      .office-badge { display: inline-block; border: 1px solid; border-radius: 4pt;
        font: 600 9pt system-ui; padding: 1pt 4pt; margin: 0 4pt }
      .office-badge svg { display: none }
      .office-name { font-weight: 400 }
    `
    win.document.head.append(style)
    render(preview, win.document.body)
    win.onafterprint = () => win.close()
    win.focus()
    win.print()
  }
  return (
    <>
      <h2>{t('Print & export', 'Imprimir y exportar')}</h2>
      <p>
        {t(
          'Printing uses the summary below. Private JSON includes additional case fields and history. Both private copies can reveal names, receipts and filenames.',
          'Se imprime el resumen. El JSON privado incluye más campos del caso y el historial. Las copias privadas pueden revelar nombres, recibos y archivos.',
        )}
      </p>
      <div class="flow">
        {selected && (
          <label>
            <input type="checkbox" checked={all} onChange={() => setAll(!all)} />
            {t('Include all cases, even archived', 'Incluir todos los casos, incluso archivados')}
          </label>
        )}
        {!selected && (
          <p>
            {t('All cases, including archived cases', 'Todos los casos, incluidos los archivados')}
          </p>
        )}
        {!hide && (
          <label>
            <input type="checkbox" checked={full} onChange={() => setFull(!full)} />
            {t('Include private case data', 'Incluir datos privados')}
          </label>
        )}
        <div class="line">
          <button type="button" class="primary" disabled={!data.length} onClick={print}>
            {t('Print / Save PDF', 'Imprimir / Guardar PDF')}
          </button>
          <button
            type="button"
            disabled={!data.length}
            onClick={() =>
              download('caseledger.json', JSON.stringify(data, null, 2), 'application/json')
            }
          >
            {t('Download JSON', 'Descargar JSON')}
          </button>
        </div>
        {blocked && (
          <p role="alert">
            {t(
              'Allow the print window and try again.',
              'Permita la ventana de impresión y vuelva a intentarlo.',
            )}
          </p>
        )}
        {preview}
        <details>
          <summary>{t('Preview JSON', 'Vista previa del JSON')}</summary>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </details>
      </div>
    </>
  )
}
