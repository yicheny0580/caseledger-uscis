import { stamp, when } from '../domain/dates'
import type { Entry } from '../domain/model'
import type { CaseDocument } from '../domain/schema'
import { Icon, usePrefs } from './common'
import { ReceiptText } from './Receipt'

function DocumentInfo({ doc, version }: { doc: CaseDocument; version?: string }) {
  const { lang, t, hide } = usePrefs()
  return (
    <div class="doc-info">
      {version && <span class="kicker">{version}</span>}
      <h4>{!hide && doc.type ? <ReceiptText text={doc.type} /> : t('Document', 'Documento')}</h4>
      <p>
        {!hide && doc.sourceType && <>{doc.sourceType} · </>}
        {when(doc.createDate, lang, true)}
      </p>
      {!hide && doc.fileName && (
        <code>
          <ReceiptText text={doc.fileName} literal />
        </code>
      )}
      {!hide && doc.contentId && (
        <details>
          <summary>{t('Content ID', 'ID de contenido')}</summary>
          <code>
            <ReceiptText text={doc.contentId} literal />
          </code>
        </details>
      )}
    </div>
  )
}

export function Documents({ row }: { row: Entry }) {
  const { lang, t } = usePrefs()
  const docs = row.documents.last?.value
  const revisions = row.journal.flatMap((batch) =>
    batch.changes.flatMap((change) =>
      change.document ? [{ ...change.document, at: batch.at }] : [],
    ),
  )
  return (
    <section class="documents">
      <h3>
        {t('On file', 'En el registro')} {docs && <span class="count">{docs.length}</span>}
      </h3>
      {!docs ? (
        <p>{t('Document list unavailable.', 'Lista de documentos no disponible.')}</p>
      ) : !docs.length ? (
        <p>{t('USCIS returned an empty document list.', 'USCIS devolvió una lista vacía.')}</p>
      ) : (
        <div class="doc-list">
          {docs.map((doc) => (
            <article class="doc-row">
              <span class="glyph">
                <Icon name="report" />
              </span>
              <DocumentInfo doc={doc} />
            </article>
          ))}
        </div>
      )}
      <section>
        <h3>{t('Version history', 'Historial de versiones')}</h3>
        {revisions.some((r) => !r.current) && (
          <p>
            {t(
              'A missing entry alone does not confirm deletion.',
              'La ausencia de un documento no confirma su eliminación.',
            )}
          </p>
        )}
        {revisions.length === 0 && (
          <p>{t('No changes recorded yet.', 'Aún no hay cambios registrados.')}</p>
        )}
        {revisions.map(({ previous, current, at }) => (
          <article class="revision slab">
            <div class="line spread">
              <strong>
                {!current
                  ? t('No longer listed', 'Ya no figura')
                  : !previous
                    ? t('Added', 'Agregado')
                    : previous.contentId &&
                        current.contentId &&
                        previous.contentId !== current.contentId
                      ? t('Content ID changed', 'Cambió el ID de contenido')
                      : t('Metadata changed', 'Cambiaron los datos')}
              </strong>
              <small>{stamp(at, lang)}</small>
            </div>
            <div class="versions">
              {previous && <DocumentInfo doc={previous} version={t('Previous', 'Anterior')} />}
              {current && (
                <DocumentInfo doc={current} version={t('At this check', 'En esta consulta')} />
              )}
            </div>
          </article>
        ))}
      </section>
    </section>
  )
}
