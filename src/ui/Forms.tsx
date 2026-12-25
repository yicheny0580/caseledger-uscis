import { useState } from 'preact/hooks'
import type { CaseInfo, Entry, Preferences } from '../domain/model'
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

function Switch({
  children,
  checked,
  describedBy,
  onChange,
}: {
  children: string
  checked: boolean
  describedBy?: string
  onChange: (value: boolean) => void
}) {
  return (
    <label>
      {children}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        aria-checked={checked}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
    </label>
  )
}

export function Settings({
  update,
  erase,
}: {
  update: (prefs: Preferences) => void
  erase: () => void
}) {
  const { t, ...p } = usePrefs()
  const [denied, setDenied] = useState(false)
  async function notify() {
    if (p.notify) return update({ ...p, notify: false })
    try {
      if ('Notification' in window && (await Notification.requestPermission()) === 'granted') {
        setDenied(false)
        update({ ...p, notify: true })
        return
      }
    } catch {}
    setDenied(true)
  }
  return (
    <div class="flow preferences">
      <h2>{t('Settings', 'Preferencias')}</h2>
      <div class="settings-group">
        <label>
          {t('Language', 'Idioma')}
          <select
            value={p.lang}
            onChange={(e) => update({ ...p, lang: e.currentTarget.value === 'es' ? 'es' : 'en' })}
          >
            <option value="en">English</option>
            <option value="es">Español</option>
          </select>
        </label>
        <label>
          {t('Appearance', 'Apariencia')}
          <select
            value={p.theme}
            onChange={(e) => update({ ...p, theme: e.currentTarget.value as Preferences['theme'] })}
          >
            <option value="auto">{t('Match system', 'Sistema')}</option>
            <option value="light">{t('Light', 'Claro')}</option>
            <option value="dark">{t('Dark', 'Oscuro')}</option>
          </select>
        </label>
      </div>
      <div class="settings-group">
        <div>
          <Switch
            checked={p.hide}
            describedBy="privacy-help"
            onChange={(hide) => update({ ...p, hide })}
          >
            {t('Privacy mode', 'Modo privado')}
          </Switch>
          <small id="privacy-help">
            {t(
              'Hide identifiers, office badges and free text in CaseLedger.',
              'Oculta los identificadores, las oficinas y el texto libre en CaseLedger.',
            )}
          </small>
        </div>
        <div>
          <Switch
            checked={p.autoAdd}
            describedBy="auto-add-help"
            onChange={(autoAdd) => update({ ...p, autoAdd })}
          >
            {t('Auto-add cases from myUSCIS', 'Agregar casos de myUSCIS automáticamente')}
          </Switch>
          <small id="auto-add-help" aria-live="polite">
            {p.autoAdd
              ? t(
                  'Save and check each new case as it appears. Removed cases stay out until you add them back.',
                  'Guarde y consulte cada caso nuevo cuando aparezca. Los casos eliminados solo volverán si los agrega manualmente.',
                )
              : t(
                  'Auto-add is off. Use Add case to save a new receipt.',
                  'La opción automática está desactivada. Use Agregar caso para guardar un recibo nuevo.',
                )}
          </small>
        </div>
        <label>
          {t('Repeat checks while this page is visible', 'Repetir consultas con la página visible')}
          <select
            value={p.interval}
            onChange={(e) => update({ ...p, interval: Number(e.currentTarget.value) })}
          >
            <option value="0">{t('Manual', 'Manual')}</option>
            {[15, 30, 60].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </label>
        <Switch checked={p.notify} onChange={notify}>
          {t(
            'Desktop notification when records change',
            'Notificación de escritorio cuando haya cambios',
          )}
        </Switch>
      </div>
      {denied && (
        <p role="alert">
          {t(
            'Notifications are unavailable or blocked.',
            'Las notificaciones no están disponibles o están bloqueadas.',
          )}
        </p>
      )}
      <div class="settings-data">
        <p>
          {t(
            'Anyone signed in to USCIS with this browser profile can see your saved cases. Use a separate browser profile for each account.',
            'Cualquier persona que inicie sesión en USCIS con este perfil puede ver los casos guardados. Use un perfil de navegador por cuenta.',
          )}
        </p>
        <button type="button" class="danger" onClick={erase}>
          <Icon name="trash" />
          {t('Erase everything', 'Borrar todo')}
        </button>
      </div>
      <div class="settings-footer">
        <small>
          CaseLedger v{__VERSION__} ·{' '}
          {t(
            'Unofficial. Verify details with USCIS.',
            'No oficial. Verifique los datos con USCIS.',
          )}
        </small>
        <div class="line">
          <a
            class="footer-link"
            href={__HOMEPAGE__}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            <Icon name="github" />
            GitHub
          </a>
          <a
            class="footer-link"
            href={`${__HOMEPAGE__}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            {t('Report an issue', 'Reportar un problema')}
            <Icon name="external" />
          </a>
        </div>
      </div>
    </div>
  )
}

export function Confirm({
  erase,
  confirm,
  back,
}: {
  erase: boolean
  confirm: () => void
  back: () => void
}) {
  const { t } = usePrefs()
  const title = erase ? t('Erase everything', 'Borrar todo') : t('Remove case', 'Eliminar caso')
  return (
    <div class="flow">
      <h2>{title}?</h2>
      <p>
        {erase
          ? t(
              'Delete all CaseLedger cases, history and preferences in this browser? Auto-add will stay off until you turn it back on in Settings.',
              '¿Eliminar todos los casos, el historial y las preferencias de CaseLedger de este navegador? La opción de agregar casos automáticamente quedará desactivada hasta que la active en Preferencias.',
            )
          : t(
              'Delete this case and its history from CaseLedger? It will stay removed until you add it back. Nothing at USCIS changes.',
              '¿Eliminar este caso y su historial de CaseLedger? Solo volverá si lo agrega manualmente. No se modifica nada en USCIS.',
            )}
      </p>
      <div class="line">
        <button type="button" onClick={back}>
          <Icon name="back" />
          {t('Cancel', 'Cancelar')}
        </button>
        <button type="button" class="danger" onClick={confirm}>
          {title}
        </button>
      </div>
    </div>
  )
}
