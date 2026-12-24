// USPS is the carrier described by USCIS. Build the link ourselves from an
// explicitly labeled number. Never reuse a URL embedded in a status or notice.
const label =
  /\b(?:tracking\s*(?:number|no\.?|#)|n[uú]mero de (?:rastreo|seguimiento))\s*(?:assigned\s*)?(?:(?:is|es)\s*)?[:#]?\s*([a-z]{2}\d{9}us|\d[\d -]{16,58}\d)\b/gi
const usps = /^(?:9\d{19}(?:\d{2})?|420(?:\d{23}|\d{27}|\d{31})|[A-Z]{2}\d{9}US)$/
const otherCarrier = /\b(?:fedex|ups|dhl)\b/i

export function deliveryNumbers(
  texts: (string | null | undefined)[],
  number?: string | null,
  carrier?: string | null,
) {
  const found = new Set<string>()
  if (carrier && !/^(?:usps|u\.?s\.? postal service|united states postal service)$/i.test(carrier))
    return []
  function add(raw: string) {
    const id = raw.replace(/[ -]/g, '').toUpperCase()
    if (usps.test(id)) found.add(id)
  }
  if (number && /^[a-z\d -]{13,60}$/i.test(number)) add(number)
  for (const text of texts) {
    if (!text || otherCarrier.test(text)) continue
    for (const match of text.matchAll(label)) if (match[1]) add(match[1])
  }
  return [...found].map((id) => ({
    id,
    url: `https://tools.usps.com/go/TrackConfirmAction?tLabels=${id}`,
  }))
}
