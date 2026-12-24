import type { Locale } from '../domain/dates'
import type { Entry } from '../domain/model'
import { officeLabel, reportedOffice } from '../domain/observations'
import { language } from '../domain/summary'

export function officeInfo(row: Entry | undefined, lang: Locale) {
  const t = language(lang)
  const { office, saved } = reportedOffice(row)
  const name = office?.jurisdictionDescription
  const code = office?.jurisdiction
  const label = officeLabel(office)
  const prefix = saved
    ? t('Last known office', 'Última oficina conocida')
    : t('Reported office', 'Oficina indicada')
  return {
    state: !label ? 'unknown' : saved ? 'saved' : 'reported',
    title: label ? [prefix, label].join(' · ') : t('Office not reported', 'Oficina sin indicar'),
    badge: [saved && t('Last known', 'Última'), code || name || t('Office —', 'Oficina —')]
      .filter(Boolean)
      .join(' '),
    name: name && code && name !== code ? name : undefined,
  }
}
