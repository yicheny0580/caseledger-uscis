import type { Locale } from './dates'

// Only compare fields decoded for the case. Never journal arbitrary raw
// properties (for example the applicant's name or a service message).
export const fieldNames = {
  statusTitle: ['Status', 'Estado'],
  statusTitleSpanish: ['Spanish status', 'Estado en español'],
  statusText: ['Status text', 'Texto del estado'],
  statusTextSpanish: ['Spanish text', 'Texto en español'],
  currentActionCode: ['Current code', 'Código actual'],
  currentActionCodeDate: ['Status date', 'Fecha del estado'],
  jurisdiction: ['Office code', 'Código de oficina'],
  jurisdictionDescription: ['Office name', 'Nombre de oficina'],
  date: ['Date', 'Fecha'],
  actionCode: ['Action code', 'Código de acción'],
  description: ['Description', 'Descripción'],
  text: ['Text', 'Texto'],
  formName: ['Form name', 'Nombre de formulario'],
  formType: ['Form', 'Formulario'],
  elisChannelType: ['Filing channel', 'Canal de presentación'],
  submissionTimestamp: ['Filing timestamp', 'Fecha y hora de presentación'],
  submissionDate: ['Filing date', 'Fecha de presentación'],
  submittedDate: ['Filing date', 'Fecha de presentación'],
  modifiedDate: ['Status modified', 'Estado modificado'],
  updatedAt: ['Update date', 'Fecha de actualización'],
  updatedAtTimestamp: ['Update timestamp', 'Fecha y hora de actualización'],
  closed: ['Closed', 'Cerrado'],
  actionRequired: ['Action required', 'Requiere acción'],
  isPremiumProcessed: ['Premium processing', 'Procesamiento prioritario'],
  isPremiumRefunded: ['Premium refund', 'Reembolso prioritario'],
  ackedByAdjudicatorAndCms: ['Adjudicator and CMS acknowledgment', 'Acuse del adjudicador y CMS'],
  cmsFailure: ['CMS failure flag', 'Indicador de error de CMS'],
  nonElisPaperFiled: ['Non-ELIS paper filing', 'Presentación en papel fuera de ELIS'],
  noticeMailingPrefIndicator: ['Notice mailing preference', 'Preferencia de envío de avisos'],
  docMailingPrefIndicator: ['Document mailing preference', 'Preferencia de envío de documentos'],
  areAllGroupStatusesComplete: [
    'Group status completion flag',
    'Indicador de estados de grupo completos',
  ],
  areAllGroupMembersAuthorizedForTravel: ['Group travel flag', 'Indicador de viaje del grupo'],
  eventId: ['Event ID', 'ID del evento'],
  eventCode: ['Event code', 'Código de evento'],
  eventDescription: ['Event description', 'Descripción del evento'],
  eventTimestamp: ['Event timestamp', 'Fecha y hora del evento'],
  eventDateTime: ['Event date', 'Fecha del evento'],
  createdAt: ['Recorded date', 'Fecha de registro'],
  createdAtTimestamp: ['Recorded timestamp', 'Fecha y hora de registro'],
  letterId: ['Letter ID', 'ID de carta'],
  noticeId: ['Notice ID', 'ID de aviso'],
  requestId: ['Request ID', 'ID de solicitud'],
  noticeText: ['Notice text', 'Texto del aviso'],
  noticeTextSpanish: ['Spanish notice', 'Aviso en español'],
  actionType: ['Type', 'Tipo'],
  generationDate: ['Issued', 'Emitido'],
  appointmentDateTime: ['Appointment', 'Cita'],
  trackingNumber: ['Tracking number', 'Número de seguimiento'],
  carrier: ['Carrier', 'Transportista'],
  expirationDate: ['Reported deadline', 'Plazo indicado'],
  responseCount: ['Responses', 'Respuestas'],
  latestResponseDate: ['Latest response', 'Última respuesta'],
  isRespondedTo: ['Response recorded', 'Respuesta registrada'],
  isExpired: ['Marked expired', 'Marcada como vencida'],
  finalized: ['Finalized', 'Finalizada'],
  fileName: ['File name', 'Nombre del archivo'],
  contentId: ['Content ID', 'ID del contenido'],
  type: ['Document type', 'Tipo de documento'],
  sourceType: ['Source', 'Origen'],
  createDate: ['Created', 'Creado'],
} as const

export type Field = keyof typeof fieldNames
export type FieldChange = { key: Field; before?: string; after?: string }

export function label(key: Field, lang: Locale) {
  return fieldNames[key][lang === 'es' ? 1 : 0]
}

export function present(value: unknown) {
  return value !== undefined && value !== null && value !== ''
}

export function fieldsOf(
  before?: Partial<Record<Field, unknown>>,
  after?: Partial<Record<Field, unknown>>,
  keys?: readonly Field[],
): FieldChange[] {
  const names =
    keys ??
    Object.keys({ ...before, ...after }).filter((k): k is Field => Object.hasOwn(fieldNames, k))
  const fields: FieldChange[] = []
  for (const key of names) {
    const a = before?.[key]
    const b = after?.[key]
    if (a === b || (!present(a) && !present(b))) continue
    fields.push({
      key,
      before: present(a) ? String(a) : undefined,
      after: present(b) ? String(b) : undefined,
    })
  }
  return fields
}
