import { useState } from 'preact/hooks'
import type { Preferences } from '../domain/model'
import { Icon, usePrefs } from './common'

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
          <span class="select-wrap">
            <select
              value={p.lang}
              onChange={(e) => update({ ...p, lang: e.currentTarget.value === 'es' ? 'es' : 'en' })}
            >
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
            <Icon name="chevronDown" />
          </span>
        </label>
        <label>
          {t('Appearance', 'Apariencia')}
          <span class="select-wrap">
            <select
              value={p.theme}
              onChange={(e) =>
                update({ ...p, theme: e.currentTarget.value as Preferences['theme'] })
              }
            >
              <option value="auto">{t('Match system', 'Sistema')}</option>
              <option value="light">{t('Light', 'Claro')}</option>
              <option value="dark">{t('Dark', 'Oscuro')}</option>
            </select>
            <Icon name="chevronDown" />
          </span>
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
          <span class="select-wrap">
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
            <Icon name="chevronDown" />
          </span>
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
