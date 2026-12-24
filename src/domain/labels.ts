import { type Locale, when } from './dates'
import { type FieldChange, fieldsOf, label } from './fields'
import type { Change, ChangeKind } from './model'
import { evidence } from './schema'
import { evidenceState, language } from './summary'
export const changeLabels: Record<ChangeKind, [string, string]> = {
  status: ['Status changed', 'Cambio de estado'],
  wording: ['Status wording changed', 'Cambio de texto'],
  office: ['Reported office changed', 'Cambio de oficina indicada'],
  history: ['Status history updated', 'Historial actualizado'],
  historyMissing: ['Status no longer listed', 'El estado ya no figura en el historial'],
  form: ['Form information changed', 'Cambió la información del formulario'],
  channel: ['Filing channel changed', 'Cambió el canal de presentación'],
  indicator: ['Case indicators changed', 'Cambiaron los indicadores del caso'],
  updated: ['Record timestamp changed', 'Fecha de actualización modificada'],
  action: ['Action required', 'Requiere acción'],
  closed: ['Case closure', 'Cierre del caso'],
  documentMissing: ['Document no longer listed', 'El documento ya no figura en la lista'],
  noticeMissing: ['Notice no longer listed', 'El aviso ya no figura en la lista'],
  appointmentMissing: ['Appointment date no longer listed', 'La fecha de la cita ya no figura'],
  document: ['Document updated', 'Documento actualizado'],
  appointment: ['Appointment updated', 'Cita actualizada'],
  notice: ['Notice updated', 'Aviso actualizado'],
  event: ['Event recorded', 'Evento registrado'],
  eventUpdated: ['Event revised', 'Evento modificado'],
  eventMissing: ['Event no longer listed', 'El evento ya no figura en la lista'],
  eventRestored: ['Event listed again', 'El evento vuelve a figurar en la lista'],
  request: ['Evidence request updated', 'Solicitud de evidencia actualizada'],
  requestMissing: [
    'Evidence request no longer listed',
    'La solicitud de evidencia ya no figura en la lista',
  ],
  premium: ['Premium processing', 'Procesamiento prioritario'],
  refund: ['Premium refund', 'Reembolso prioritario'],
  submitted: ['Filing date', 'Fecha de presentación'],
}

export function changeFields(change: Change) {
  return change.fields ?? fieldsOf(change.document?.previous, change.document?.current)
}

export function fieldText(field: FieldChange, lang: Locale) {
  const flag = [
    'actionRequired',
    'closed',
    'isPremiumProcessed',
    'isPremiumRefunded',
    'isExpired',
    'isRespondedTo',
    'finalized',
    'ackedByAdjudicatorAndCms',
    'cmsFailure',
    'nonElisPaperFiled',
    'noticeMailingPrefIndicator',
    'docMailingPrefIndicator',
    'areAllGroupStatusesComplete',
    'areAllGroupMembersAuthorizedForTravel',
  ].includes(field.key)
  const value = (x?: string) =>
    !flag ? x : x === 'true' ? (lang === 'es' ? 'Sí' : 'Yes') : x === 'false' ? 'No' : x
  return [value(field.before), value(field.after)].filter(Boolean).join(' → ')
}

export function describeChange(change: Change, lang: Locale) {
  const t = language(lang)
  const dated = ['appointment', 'appointmentMissing', 'submitted', 'updated'].includes(change.kind)
  function value(text: string) {
    if (change.kind === 'request' || change.kind === 'requestMissing') {
      let parsed: unknown
      try {
        parsed = JSON.parse(text)
      } catch {
        return t('Review notice', 'Revise el aviso')
      }
      const result = evidence.safeParse(parsed)
      if (!result.success) return t('Review notice', 'Revise el aviso')
      const r = result.data
      const description = {
        conflict: t('Verify conflicting response details', 'Verifique la respuesta contradictoria'),
        recorded: t('Response recorded', 'Respuesta registrada'),
        open: t('No response reported', 'Sin respuesta registrada'),
        finalized: t('Finalized', 'Finalizada'),
        expired: t('Expired', 'Vencida'),
        unknown: t('Response unknown', 'Respuesta desconocida'),
      }
      return [
        r.actionType,
        description[evidenceState(r)],
        r.expirationDate && when(r.expirationDate, lang),
        r.responseCount != null && [t('Responses', 'Respuestas'), r.responseCount].join(' '),
      ]
        .filter(Boolean)
        .join(' · ')
    }
    if (['action', 'closed', 'premium', 'refund'].includes(change.kind))
      return text === 'true' ? t('Yes', 'Sí') : t('No', 'No')
    if (dated) return when(text, lang, true)
    return text
  }
  if (change.kind === 'indicator')
    return changeFields(change)
      .map((f) => [label(f.key, lang), fieldText(f, lang)].join(' · '))
      .join(' / ')
  const before = change.before && value(change.before)
  const after = change.after && value(change.after)
  if (dated && before && before === after && change.before !== change.after)
    return [change.before, change.after].join(' → ')
  return [before === after ? undefined : before, after].filter(Boolean).join(' → ')
}
