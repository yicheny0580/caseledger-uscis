import { useState } from 'preact/hooks'
import { type Entry, form, unread } from '../domain/model'
import { sources } from '../domain/schema'
import type { Raw } from '../services/uscis'
import { Details, Freshness, Sources } from './CaseDetails'
import { CopyButton, Icon, Label, usePrefs } from './common'
import { Documents } from './Documents'
import { Receipt } from './Receipt'
import { Timeline } from './Timeline'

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
          {tab === 1 && <Timeline row={row} now={now} />}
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
