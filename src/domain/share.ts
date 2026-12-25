import { type DateValue, type Locale, parseDate } from './dates'
import { type Entry, filed, safeForm } from './model'
import { meanings } from './niem'
import {
  currentStatus,
  eventObservations,
  noticesOf,
  officeLabel,
  reportedOffice,
} from './observations'
import type { StatusRecord } from './schema'
import { language } from './summary'

export const shareZones = [
  { id: 'UTC', label: ['UTC', 'UTC'] },
  { id: 'America/New_York', label: ['US Eastern', 'EE. UU. Este'] },
  { id: 'America/Chicago', label: ['US Central', 'EE. UU. Centro'] },
  { id: 'America/Denver', label: ['US Mountain', 'EE. UU. Montaña'] },
  { id: 'America/Los_Angeles', label: ['US Pacific', 'EE. UU. Pacífico'] },
] as const

export type ShareZone = (typeof shareZones)[number]['id']

export type ShareOptions = {
  lang: Locale
  zone: ShareZone
  now?: Date
}

type ShareItem = {
  sortAt: number
  order: number
  day?: string
  stamp?: string
  text: string
}

const receiptPattern = /(?<![A-Za-z0-9])[A-Za-z]{3}[-\s]?[\d*](?:-?\d){9}(?![A-Za-z0-9])/g
const trackingPattern =
  /(?<![A-Za-z0-9])(?:[A-Za-z]{2}\d{9}US|420(?:\s?\d){23,31}|9(?:\s?\d){19,25})(?![A-Za-z0-9])/gi

export function scrub(value?: string | null) {
  if (!value) return undefined
  const cleaned = value
    .replace(receiptPattern, '[redacted]')
    .replace(trackingPattern, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned || undefined
}

function zonedParts(date: Date, zone: ShareZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'short',
  }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''
  const hour = get('hour') === '24' ? '00' : get('hour')
  const day = `${get('year')}-${get('month')}-${get('day')}`
  const tz = zone === 'UTC' ? 'UTC' : get('timeZoneName') || zone
  return { day, stamp: `${day} ${hour}:${get('minute')} ${tz}` }
}

function formatValue(value: DateValue, zone: ShareZone) {
  const parsed = parseDate(value)
  if (!parsed) return undefined
  if (parsed.timed && parsed.zoned) {
    const { day, stamp } = zonedParts(parsed.date, zone)
    return { day, stamp, sortAt: parsed.date.getTime(), timed: true }
  }
  return {
    day: parsed.day,
    stamp: parsed.day,
    sortAt: Date.parse(`${parsed.day}T00:00:00Z`),
    timed: false,
  }
}

function bestDate(...values: DateValue[]) {
  return values.find((value) => parseDate(value))
}

function dayOffset(day: string | undefined, filedDay: string | undefined, lang: Locale) {
  if (!day || !filedDay) return undefined
  const delta = Math.round((Date.parse(day) - Date.parse(filedDay)) / 86400000)
  if (delta < 0) return undefined
  if (delta === 0) return lang === 'es' ? 'Día 0' : 'Day 0'
  return `+${delta}d`
}

export function shareTimeline(entry: Entry, { lang, zone, now = new Date() }: ShareOptions) {
  const t = language(lang)
  const d = entry.detail.last?.value
  const s = entry.status.last?.value
  const formCode = safeForm(entry)
  const channel = scrub(d?.elisChannelType)
  const premium = d?.isPremiumProcessed ?? s?.isPremiumProcessed
  const filedRaw = filed(entry)
  const filedDay = formatValue(filedRaw, zone)?.day
  const todayDay = zonedParts(now, zone).day
  const elapsed = filedDay
    ? Math.round((Date.parse(todayDay) - Date.parse(filedDay)) / 86400000)
    : undefined
  const { office, saved } = reportedOffice(entry)
  const officeText = scrub(officeLabel(office))
  const currentTitle = scrub(
    (lang === 'es' && s?.statusTitleSpanish) || s?.statusTitle || s?.statusTitleSpanish,
  )
  const currentStatusDay = formatValue(s?.currentActionCodeDate, zone)?.day
  const latestUpdateRaw = bestDate(d?.updatedAtTimestamp, d?.updatedAt, s?.modifiedDate)
  const latestUpdate = formatValue(latestUpdateRaw, zone)

  const header: string[] = [
    [
      formCode ? `${t('Form', 'Formulario')} ${formCode}` : t('USCIS Case', 'Caso USCIS'),
      channel,
      premium === true ? t('Premium processing', 'Procesamiento prioritario') : undefined,
    ]
      .filter(Boolean)
      .join(' · '),
  ]
  if (filedDay) {
    const age =
      elapsed == null || elapsed < 0
        ? undefined
        : elapsed === 0
          ? t('today', 'hoy')
          : elapsed === 1
            ? t('1 day', '1 día')
            : `${elapsed} ${t('days', 'días')}`
    header.push(`${t('Filed', 'Presentado')}: ${filedDay}${age ? ` (${age})` : ''}`)
  }
  if (officeText) {
    header.push(
      `${
        saved
          ? t('Last known office', 'Última oficina conocida')
          : t('Current office', 'Oficina actual')
      }: ${officeText}`,
    )
  }
  if (currentTitle) {
    header.push(
      `${t('Current status', 'Estado actual')}: ${currentTitle}${
        currentStatusDay ? ` (${currentStatusDay})` : ''
      }`,
    )
  }
  if (latestUpdate) {
    header.push(`${t('Last API update', 'Última actualización API')}: ${latestUpdate.stamp}`)
  }

  const items: ShareItem[] = []
  const coveredStamps = new Set<string>()
  const coveredDays = new Set<string>()

  if (filedDay) {
    coveredDays.add(filedDay)
    items.push({
      sortAt: Date.parse(`${filedDay}T00:00:00Z`),
      order: 0,
      day: filedDay,
      stamp: filedDay,
      text: channel
        ? `${t('Case filed', 'Caso presentado')} (${channel})`
        : t('Case filed', 'Caso presentado'),
    })
  }

  const statusTitlesByCode = new Map<string, Set<string>>()
  const seenStatuses = new Set<string>()
  function addStatus(record: StatusRecord) {
    const title = scrub(
      (lang === 'es' && record.statusTitleSpanish) ||
        record.statusTitle ||
        record.statusTitleSpanish,
    )
    const code = scrub(record.actionCode)
    if (code && title) {
      const set = statusTitlesByCode.get(code) ?? new Set<string>()
      set.add(title)
      statusTitlesByCode.set(code, set)
    }
    if (!title && !code) return
    const formatted = formatValue(record.date, zone)
    const key = JSON.stringify([formatted?.day ?? '', code ?? '', title ?? ''])
    if (seenStatuses.has(key)) return
    seenStatuses.add(key)
    if (formatted) {
      coveredStamps.add(formatted.stamp)
      coveredDays.add(formatted.day)
    }
    const label = title
      ? `${t('Status', 'Estado')}: ${title}${code ? ` [${code}]` : ''}`
      : `${t('Status', 'Estado')} [${code}]`
    items.push({
      sortAt: formatted?.sortAt ?? Number.POSITIVE_INFINITY,
      order: 1,
      day: formatted?.day,
      stamp: formatted?.stamp,
      text: label,
    })
  }

  if (s) {
    const current = currentStatus(s)
    if (current) addStatus(current)
    for (const row of s.historicalCaseStatuses ?? []) addStatus(row)
    for (const row of entry.earlierStatuses ?? []) addStatus(row)
  }

  for (const n of noticesOf(entry)?.value ?? []) {
    const issued = formatValue(n.generationDate, zone)
    const apptDay = formatValue(n.appointmentDateTime, zone)?.day
    const primary = issued ?? (apptDay ? formatValue(apptDay, zone) : undefined)
    if (!primary) continue
    const category = scrub(n.actionType) ?? t('Notice', 'Aviso')
    const apptNote = apptDay ? ` (${t('Appointment date', 'Fecha de cita')}: ${apptDay})` : ''
    items.push({
      sortAt: primary.sortAt,
      order: 2,
      day: primary.day,
      stamp: primary.day,
      text: `${t('Notice', 'Aviso')}: ${category}${apptNote}`,
    })
  }

  for (const r of d?.evidenceRequests ?? entry.omittedDetail?.evidenceRequests ?? []) {
    const issued = formatValue(r.generationDate, zone)
    const deadline = formatValue(r.expirationDate, zone)?.day
    const primary = issued ?? (deadline ? formatValue(deadline, zone) : undefined)
    if (primary) {
      const category = scrub(r.actionType) ?? t('Evidence request', 'Solicitud de evidencia')
      const deadlineNote = deadline ? ` (${t('Deadline', 'Fecha límite')}: ${deadline})` : ''
      items.push({
        sortAt: primary.sortAt,
        order: 3,
        day: primary.day,
        stamp: primary.day,
        text: `${category}${deadlineNote}`,
      })
    }
    const response = formatValue(r.latestResponseDate, zone)
    if (response) {
      items.push({
        sortAt: response.sortAt,
        order: 3,
        day: response.day,
        stamp: response.stamp,
        text: t('Evidence response recorded', 'Respuesta de evidencia registrada'),
      })
    }
  }

  for (const { event: e } of eventObservations(entry)) {
    const code = scrub(e.eventCode)
    const supplied = scrub(e.eventDescription)
    const titles = code ? statusTitlesByCode.get(code) : undefined
    const matchedStatus = titles?.size === 1 ? titles.values().next().value : undefined
    const dict = code && Object.hasOwn(meanings, code) ? meanings[code] : undefined
    const desc = supplied ?? dict ?? matchedStatus
    if (!code && !desc) continue

    const occurred = formatValue(bestDate(e.eventTimestamp, e.eventDateTime), zone)
    const latest = formatValue(
      bestDate(e.updatedAtTimestamp, e.updatedAt, e.createdAtTimestamp, e.createdAt),
      zone,
    )
    const primary =
      occurred && latest
        ? latest.sortAt > occurred.sortAt
          ? latest
          : occurred
        : (occurred ?? latest)
    if (occurred) {
      coveredStamps.add(occurred.stamp)
      coveredDays.add(occurred.day)
    }
    if (latest) {
      coveredStamps.add(latest.stamp)
      coveredDays.add(latest.day)
    }
    const evOffice = scrub(officeLabel(e))
    let text = code
      ? desc
        ? `${t('API event', 'Evento API')} [${code}]: ${desc}`
        : `${t('API event', 'Evento API')} [${code}]`
      : `${t('API event', 'Evento API')}: ${desc}`
    if (evOffice) text += ` · ${evOffice}`
    if (occurred && latest && primary === latest && latest.stamp !== occurred.stamp) {
      text += ` (${t('event', 'evento')}: ${occurred.stamp})`
    }
    items.push({
      sortAt: primary?.sortAt ?? Number.POSITIVE_INFINITY,
      order: 4,
      day: primary?.day,
      stamp: primary?.stamp,
      text,
    })
  }

  const updateCandidates: DateValue[] = []
  for (const batch of entry.journal) {
    const { day } = zonedParts(new Date(batch.at), zone)
    for (const change of batch.changes) {
      if (change.kind === 'office') {
        const before = scrub(change.before)
        const after = scrub(change.after)
        const move = [before, after].filter(Boolean).join(' → ')
        if (move) {
          items.push({
            sortAt: batch.at,
            order: 5,
            day,
            stamp: day,
            text: `${t('Reported office changed', 'Cambio de oficina indicada')}: ${move}`,
          })
        }
      } else if (change.kind === 'updated') {
        if (change.before) updateCandidates.push(change.before)
        if (change.after) updateCandidates.push(change.after)
      } else if (change.kind === 'indicator') {
        const acked = change.fields?.find(
          (f) => f.key === 'ackedByAdjudicatorAndCms' && f.after === 'true',
        )
        if (acked) {
          items.push({
            sortAt: batch.at,
            order: 5,
            day,
            stamp: day,
            text: t(
              'API flag: Adjudicator & CMS acknowledged',
              'Indicador API: Acuse del adjudicador y CMS',
            ),
          })
        }
      }
    }
  }
  if (latestUpdateRaw) updateCandidates.push(latestUpdateRaw)

  const seenUpdates = new Set<string>()
  for (const raw of updateCandidates) {
    const formatted = formatValue(raw, zone)
    if (!formatted) continue
    if (seenUpdates.has(formatted.stamp)) continue
    if (formatted.timed ? coveredStamps.has(formatted.stamp) : coveredDays.has(formatted.day))
      continue
    seenUpdates.add(formatted.stamp)
    items.push({
      sortAt: formatted.sortAt,
      order: 6,
      day: formatted.day,
      stamp: formatted.stamp,
      text: t(
        'API record updated (no status change)',
        'Registro API actualizado (sin cambio de estado)',
      ),
    })
  }

  items.sort((a, b) => a.sortAt - b.sortAt || a.order - b.order)

  if (!items.length) return header.join('\n')

  const lines = items.map((item) => {
    const offset = dayOffset(item.day, filedDay, lang)
    const whenPart = item.stamp ?? t('Date unknown', 'Fecha desconocida')
    return `- ${whenPart}${offset ? ` (${offset})` : ''} — ${item.text}`
  })

  return [...header, '', t('Timeline', 'Cronología'), ...lines].join('\n')
}
