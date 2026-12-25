import { useState } from 'preact/hooks'
import type { CaseInfo, Entry } from '../domain/model'
import { receiptNumber } from '../domain/schema'
import { Icon, usePrefs } from './common'
import { OfficeBadge, Receipt } from './Receipt'

export function Editor({
  row,
  available,
  save,
  back,
}: {
  row?: Entry
  available: string[]
  save: (info: CaseInfo) => Promise<void>
  back: () => void
}) {
  const { t, hide, autoAdd } = usePrefs()
  const [number, setNumber] = useState(row?.receipt ?? '')
  const [nickname, setNickname] = useState(row?.nickname ?? '')
  const [group, setGroup] = useState(row?.group ?? '')
  const [inquiry, setInquiry] = useState(row?.inquiry ?? '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const receipt = receiptNumber(number)
  async function submit() {
    if (!receipt)
      return setError(
        t(
          'Use three letters followed by ten digits or an asterisk and nine digits.',
          'Use tres letras seguidas de diez dígitos o un asterisco y nueve dígitos.',
        ),
      )
    setSaving(true)
    try {
      await save({ receipt, nickname: nickname.trim(), group: group.trim(), inquiry })
    } catch (error) {
      setError(
        error instanceof Error && error.name === 'ConstraintError'
          ? t(
              'This receipt is already saved. Check archived cases too.',
              'Ya existe este recibo. Revise también los casos archivados.',
            )
          : t(
              'Could not save. Check available site storage.',
              'No se pudo guardar. Revise el almacenamiento del sitio.',
            ),
      )
      setSaving(false)
    }
  }
  const replacing = !!row && !!receipt && row.receipt !== receipt
  const privateEdit = hide && !!row
  const hasDetails = !!row && !!(row.inquiry || (!hide && (row.nickname || row.group)))
  return (
    <form
      class="flow editor"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <div>
        <h2>{row ? t('Edit case', 'Editar caso') : t('Add a case', 'Agregar caso')}</h2>
        {!row && autoAdd && (
          <p>
            {t(
              'CaseLedger adds cases from myUSCIS automatically. Use this form if a case is missing.',
              'CaseLedger agrega sus casos de myUSCIS automáticamente. Use este formulario si falta un caso.',
            )}
          </p>
        )}
      </div>
      {privateEdit ? (
        <p>
          {t(
            'Turn off privacy mode to edit identifiers.',
            'Desactive el modo privado para editar identificadores.',
          )}
        </p>
      ) : (
        <>
          {!row && !hide && available.length > 0 && (
            <div>
              <h4>
                {autoAdd
                  ? t('Add back a removed case', 'Volver a agregar un caso eliminado')
                  : t('Found on this account page', 'En esta página de la cuenta')}
              </h4>
              <div class="line">
                {available.map((r) => (
                  <button
                    type="button"
                    key={r}
                    aria-label={r}
                    aria-pressed={receipt === r}
                    onClick={() => setNumber(r)}
                  >
                    <Receipt number={r} />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <label for="case-receipt">{t('Receipt number', 'Número de recibo')}</label>
            <div class="receipt-edit">
              <input
                id="case-receipt"
                required
                aria-describedby="receipt-help"
                spellcheck={false}
                value={number}
                onInput={(e) => setNumber(e.currentTarget.value)}
                maxLength={24}
              />
              {receipt && !hide && <OfficeBadge number={receipt} />}
            </div>
            <small id="receipt-help">
              {t(
                'Only enter receipts belonging to your own signed-in account. Do not look up other people’s cases. Some paper cases are unavailable online.',
                'Ingrese únicamente recibos que pertenezcan a su propia cuenta iniciada. No consulte casos de otras personas. Algunos casos en papel no están disponibles en línea.',
              )}
            </small>
          </div>
        </>
      )}
      <details class="personal" open={hasDetails}>
        <summary>
          <Icon name={privateEdit ? 'calendar' : 'settings'} />
          <span>
            {privateEdit
              ? t('Inquiry reminder', 'Recordatorio de consulta')
              : t('Labels & reminder', 'Etiquetas y recordatorio')}
          </span>
          <small>{t('Optional', 'Opcional')}</small>
          <Icon name="chevron" />
        </summary>
        <div class="personal-fields">
          {!privateEdit && (
            <>
              <div>
                <label>
                  {t('Nickname', 'Alias')}
                  <input
                    value={nickname}
                    aria-describedby="nickname-help"
                    placeholder={t('Work permit', 'Permiso de trabajo')}
                    onInput={(e) => setNickname(e.currentTarget.value)}
                    maxLength={60}
                  />
                </label>
                <small id="nickname-help">
                  {t(
                    'Replaces the form number in your list.',
                    'Sustituye el número de formulario en la lista.',
                  )}
                </small>
              </div>
              <div>
                <label>
                  {t('Group', 'Grupo')}
                  <input
                    value={group}
                    aria-describedby="group-help"
                    placeholder={t('Family', 'Familia')}
                    onInput={(e) => setGroup(e.currentTarget.value)}
                    maxLength={48}
                  />
                </label>
                <small id="group-help">
                  {t(
                    'Use the same group to filter related cases.',
                    'Use el mismo grupo para filtrar casos relacionados.',
                  )}
                </small>
              </div>
            </>
          )}
          <div class="reminder">
            <label>
              {t('Inquiry reminder', 'Recordatorio de consulta')}
              <input
                type="date"
                aria-describedby="inquiry-help"
                value={inquiry}
                onInput={(e) => setInquiry(e.currentTarget.value)}
              />
            </label>
            <small id="inquiry-help">
              {t(
                'The Action center reminds you to check this case. CaseLedger never sends an inquiry.',
                'El Centro de acción le recuerda que revise el caso. CaseLedger nunca envía una consulta.',
              )}
            </small>
          </div>
        </div>
      </details>
      {replacing && (
        <label class="callout">
          <input type="checkbox" required />
          {t(
            'Replace the original receipt and delete its saved history from CaseLedger.',
            'Sustituir el recibo original y eliminar su historial en CaseLedger.',
          )}
        </label>
      )}
      {error && (
        <p role="alert" class="callout">
          {error}
        </p>
      )}
      <div class="line">
        <button class="primary" type="submit" disabled={saving}>
          {row ? t('Save changes', 'Guardar cambios') : t('Save case', 'Guardar caso')}
        </button>
        <button type="button" onClick={back}>
          {t('Cancel', 'Cancelar')}
        </button>
      </div>
    </form>
  )
}
